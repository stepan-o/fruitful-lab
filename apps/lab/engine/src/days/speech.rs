//! Physical delivery of clauses and reservation of the four optional openings.
//! A recording or caption never supplies a private receipt on its own.
use super::*;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub(super) enum Opening {
    Queue,
    FirstPause,
    SecondPause,
    WalkOut,
}
#[derive(Clone, Copy, Serialize, Deserialize)]
pub(super) struct Clause {
    at: u32,
    fact: Fact,
}
#[derive(Clone, Copy, Serialize, Deserialize)]
enum Fact {
    Pressman,
    Runner,
    #[cfg(test)]
    Synthetic,
}
#[derive(Clone, Serialize, Deserialize)]
pub(super) struct Reservation {
    speaker: usize,
    listener: Option<usize>,
    opening: Option<Opening>,
    until: u32,
    clauses: VecDeque<Clause>,
}
#[derive(Clone, Default, Serialize, Deserialize)]
pub(super) struct Speech {
    windows: BTreeMap<Opening, u32>,
    spent: Vec<Opening>,
    active: Option<Reservation>,
}
impl Speech {
    pub(super) fn open(&mut self, opening: Opening, until: u32) {
        self.windows.entry(opening).or_insert(until);
    }
    fn reserve(&mut self, offer: Reservation, tick: u32) -> bool {
        if let Some(window) = offer.opening {
            if self.spent.contains(&window)
                || self.windows.get(&window).is_none_or(|until| tick > *until)
            {
                return false;
            }
        }
        if self.active.is_some() {
            return false;
        }
        self.active = Some(offer);
        true
    }
    pub(super) fn required(&mut self, tick: u32) {
        self.active = None;
        self.reserve(
            Reservation {
                speaker: STILETTO,
                listener: None,
                opening: None,
                until: tick + 90,
                clauses: VecDeque::from([
                    Clause {
                        at: tick + 31,
                        fact: Fact::Pressman,
                    },
                    Clause {
                        at: tick + 74,
                        fact: Fact::Runner,
                    },
                ]),
            },
            tick,
        );
    }
    pub(super) fn pending(&self) -> bool {
        self.active.is_some()
    }
    pub(super) fn cancel(&mut self) {
        self.active = None;
    }
    pub(super) fn pause_opening(&mut self, tick: u32) {
        if !self.windows.contains_key(&Opening::FirstPause) {
            self.open(Opening::FirstPause, tick + 160);
        } else if self
            .windows
            .get(&Opening::FirstPause)
            .is_some_and(|end| tick > *end)
        {
            self.open(Opening::SecondPause, tick + 160);
        }
    }
}
impl Episode {
    pub(super) fn deliver_speech(&mut self) {
        let Some(mut r) = self.speech.active.take() else {
            return;
        };
        let sender = &self.actors[r.speaker];
        let reachable = |i: usize| {
            let target = &self.actors[i];
            sender.mind.room == target.mind.room
                && hearing(
                    sender.at(),
                    target.at(),
                    self.drive.actual != Speed::Stopped,
                )
        };
        let attentive = |i: usize| {
            !matches!(
                self.actors[i].duty.as_str(),
                "checking out" | "crossing Security" | "switching drive"
            )
        };
        if self.tick > r.until
            || r.opening.is_none() && !self.at_receiver(r.speaker)
            || r.listener.is_some_and(|i| !reachable(i))
        {
            return;
        }
        let Some(clause) = r.clauses.front().copied() else {
            return;
        };
        if self.tick < clause.at {
            self.speech.active = Some(r);
            return;
        }
        let receivers: Vec<_> = (0..10)
            .filter(|&i| {
                i != r.speaker
                    && reachable(i)
                    && attentive(i)
                    && !(i == SAM
                        && self.perception.sam_masked
                        && matches!(clause.fact, Fact::Runner))
            })
            .collect();
        let (fact, clause_id, perceived) = match clause.fact {
            Fact::Pressman => (
                "pressman.in_logistics",
                "pressman",
                "pressman was in Logistics",
            ),
            Fact::Runner => (RUNNER, "runner", "runner was still in line"),
            #[cfg(test)]
            Fact::Synthetic => ("fixture.contact", "fixture", "fixture.contact"),
        };
        let addressed = r.listener.is_none_or(|i| receivers.contains(&i));
        if let (Some(opening), Some(listener)) = (r.opening, r.listener) {
            if receivers.contains(&listener) && !self.speech.spent.contains(&opening) {
                self.speech.spent.push(opening);
            }
        }
        for listener in receivers {
            let receipt = json!({"day":self.day,"tick":self.tick,"clause":clause_id,"perceived":perceived,
                "addressed":r.listener==Some(listener)});
            self.actors[listener]
                .mind
                .believe(fact, receipt, name(r.speaker), self.tick as i32);
        }
        r.clauses.pop_front();
        if addressed && !r.clauses.is_empty() {
            self.speech.active = Some(r);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn interruption_spends_only_a_received_opening() {
        let mut d = Episode::new(1);
        d.day = 2;
        d.tick = 20;
        d.actors[SAM].place([8400, 2000]);
        d.actors[2].place([8800, 2500]);
        d.actors[3].place([9300, 2130]);
        d.speech.open(Opening::FirstPause, 80);
        let reserve = |d: &mut Episode| {
            d.speech.reserve(
                Reservation {
                    speaker: SAM,
                    listener: Some(2),
                    opening: Some(Opening::FirstPause),
                    until: 80,
                    clauses: VecDeque::from([
                        Clause {
                            at: 22,
                            fact: Fact::Synthetic,
                        },
                        Clause {
                            at: 44,
                            fact: Fact::Synthetic,
                        },
                    ]),
                },
                d.tick,
            )
        };
        assert!(reserve(&mut d));
        d.tick = 21;
        d.actors[2].place([21705, 12400]);
        d.deliver_speech();
        assert!(!d.speech.pending());
        assert!(d.speech.spent.is_empty());
        assert!(!d.actors[3].mind.beliefs.contains_key("fixture.contact"));
        d.actors[2].place([8800, 2500]);
        assert!(reserve(&mut d));
        d.actors[2].duty = "switching drive".into();
        d.tick = 22;
        d.deliver_speech();
        assert!(d.speech.spent.is_empty());
        assert_eq!(
            d.actors[3].mind.beliefs["fixture.contact"].value["addressed"],
            false
        );
        d.actors[2].duty = "available".into();
        assert!(reserve(&mut d));
        d.tick = 23;
        d.deliver_speech();
        assert_eq!(d.speech.spent.len(), 1);
        assert_eq!(
            d.actors[2].mind.beliefs["fixture.contact"].value["addressed"],
            true
        );
        assert_eq!(
            d.actors[3].mind.beliefs["fixture.contact"].value["addressed"],
            false
        );
        d.actors[2].place([21705, 12400]);
        d.tick = 44;
        d.deliver_speech();
        assert!(!reserve(&mut d));
        assert_eq!(d.actors[2].mind.beliefs["fixture.contact"].tick, 23);
    }
}
