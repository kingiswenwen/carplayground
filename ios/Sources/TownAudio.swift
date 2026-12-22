import AVFoundation

/// Short recorded lines, interrupted immediately when the child changes the scene.
@MainActor
final class TownAudio: NSObject, AVAudioPlayerDelegate {
  private var effects = [String: AVAudioPlayer]()
  private var narrator: AVAudioPlayer?
  private var queue = [URL]()

  func say(_ clips: [String], voice: String) {
    stopNarration()
    queue = clips.compactMap { key in
      let name = key.hasPrefix("en-") ? key : voice + "-" + key
      return Bundle.main.url(forResource: name, withExtension: "m4a", subdirectory: "Sounds")
    }
    playNext()
  }

  private func playNext() {
    narrator = nil
    while !queue.isEmpty {
      guard let player = try? AVAudioPlayer(contentsOf: queue.removeFirst()) else { continue }
      player.delegate = self
      narrator = player
      if player.play() { return }
    }
  }

  nonisolated func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
    Task { @MainActor in if self.narrator === player { self.playNext() } }
  }

  func play(_ name: String) {
    if effects[name] == nil,
      let url = Bundle.main.url(forResource: name, withExtension: "wav", subdirectory: "Sounds")
    {
      effects[name] = try? AVAudioPlayer(contentsOf: url)
      effects[name]?.volume = 0.44
    }
    effects[name]?.currentTime = 0
    effects[name]?.play()
  }

  func stopNarration() {
    queue.removeAll()
    narrator?.stop()
    narrator = nil
  }

  func stop() {
    stopNarration()
    for player in effects.values { player.stop() }
  }
}
