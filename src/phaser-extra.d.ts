declare namespace Phaser.Sound {
  interface BaseSound {
    /** What the sound was last set to. Phaser has it at run time, but its types leave it out. */
    readonly currentConfig: Phaser.Types.Sound.SoundConfig;
  }
}
