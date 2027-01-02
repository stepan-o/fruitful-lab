pub mod bdi;
pub mod days;
pub mod history;
pub mod host;
pub mod navigation;
pub mod run;
pub mod session;
#[cfg(not(target_arch = "wasm32"))]
pub mod socket;
pub mod world;
#[cfg(test)]
mod tests {
    use super::run::Game;
    #[test]
    fn days_episode_is_deterministic() {
        let mut a = Game::new(7);
        let mut b = Game::new(7);
        for _ in 0..240 {
            a.step();
            b.step();
        }
        assert_eq!(a.project(), b.project());
        let mut c = Game::new(8);
        for _ in 0..240 {
            c.step();
        }
        assert_ne!(a.project(), c.project());
    }
}
