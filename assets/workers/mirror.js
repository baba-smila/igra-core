onmessage = function (e) {
  const { buffer, width, height } = e.data;
  const data = new Uint8ClampedArray(buffer);

  // Mirror the image horizontally
  // Try another method
  const mirroredData = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIndex = (y * width + x) * 4;
      const destIndex = (y * width + (width - x - 1)) * 4;
      mirroredData[destIndex] = data[srcIndex];
      mirroredData[destIndex + 1] = data[srcIndex + 1];
      mirroredData[destIndex + 2] = data[srcIndex + 2];
      mirroredData[destIndex + 3] = data[srcIndex + 3];
    }
  }

  // Copy the mirrored data back to the original buffer
  for (let i = 0; i < data.length; i++) {
    data[i] = mirroredData[i];
  }

  // Send the mirrored data back to the main thread
  postMessage('done');
};
