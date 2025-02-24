class AudioBufferProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufferSize = 5 * sampleRate; // 5 seconds buffer
    this.audioBuffer = new Float32Array(this.bufferSize);
    this.writeIndex = 0;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    if (input.length > 0) {
      const inputChannel = input[0];
      for (let i = 0; i < inputChannel.length; i++) {
        this.audioBuffer[this.writeIndex] = inputChannel[i];
        this.writeIndex = (this.writeIndex + 1) % this.bufferSize;
      }
    }
    return true;
  }
}

registerProcessor('audio-buffer-processor', AudioBufferProcessor);
