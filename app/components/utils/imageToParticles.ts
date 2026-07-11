export interface Particle {
  x: number;
  y: number;
  z: number;
}

export async function imageToParticles(
  imagePath: string,
  spacing = 20
): Promise<Particle[]> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.src = imagePath;

    image.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        reject("Canvas not supported");
        return;
      }

      // Resize image before processing
      const MAX_WIDTH = 1200;

      const resizeScale = MAX_WIDTH / image.width;

      canvas.width = MAX_WIDTH;
      canvas.height = image.height * resizeScale;

      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

      const pixels = ctx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      ).data;

      const particles: Particle[] = [];

      // Scale used in the 3D world
      const scale = 0.08;

      for (let y = 0; y < canvas.height; y += spacing) {
        for (let x = 0; x < canvas.width; x += spacing) {
          const index = (y * canvas.width + x) * 4;

          const alpha = pixels[index + 3];

          // Only keep visible pixels
          if (alpha > 30) {
            particles.push({
              x: (x - canvas.width / 2) * scale,
              y: -(y - canvas.height / 2) * scale,
              z: 0,
            });
          }
        }
      }

      resolve(particles);
    };

    image.onerror = () => reject("Unable to load image.");
  });
}