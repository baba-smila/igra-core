declare global {
  interface MediaStream {
    filterTracks(type: 'audio' | 'video'): MediaStreamTrack[];
    addStreamTracks(stream: MediaStream, type?: 'audio' | 'video'): void;
  }
}

if (typeof MediaStream !== 'undefined') {
  MediaStream.prototype.filterTracks = function (type: 'audio' | 'video') {
    return this.getTracks().filter((track) => track.kind === type);
  };

  MediaStream.prototype.addStreamTracks = function (
    stream: MediaStream,
    type?: 'audio' | 'video',
  ) {
    const tracks = type ? stream.filterTracks('audio') : stream.getTracks();

    tracks.forEach((track) => this.addTrack(track));
  };
}
