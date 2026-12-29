use sha2::{Digest, Sha256};
use std::{fs, path::Path};

fn add_tree(input: &mut Sha256, path: &Path) {
    println!("cargo:rerun-if-changed={}", path.display());
    if path.is_dir() {
        let mut children: Vec<_> = fs::read_dir(path)
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .collect();
        children.sort();
        for child in children {
            add_tree(input, &child);
        }
    } else {
        input.update(path.to_str().unwrap());
        input.update([0]);
        input.update(fs::read(path).unwrap());
        input.update([0]);
    }
}
fn main() {
    let mut input = Sha256::new();
    for file in [
        "src",
        "build.rs",
        "Cargo.toml",
        "Cargo.lock",
        "rust-toolchain.toml",
        "content/days-compact-render.json",
        "content/days-one-score.json",
        "content/day-one.json",
        // Embedded app-side sources: without these, cargo keeps a stale score/geometry
        // whenever the canonical design changes but engine src does not.
        "../lib/loopforge/intro/score.json",
        "../lib/loopforge/intro/geometry.json",
        "../lib/loopforge/shifts/manuscript.json",
    ] {
        add_tree(&mut input, Path::new(file));
    }
    println!("cargo:rustc-env=LOOPFORGE_BUILD={:x}", input.finalize());
}
