let video;
let detailStep;
let thresholdVal = 175;
let isMobileDevice;
let facingMode = 'user';
let videoPlaying = true;
let screenshotImage;

function isMobile() {
  return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent) || window.innerWidth <= 540;
}

function startVideo(cameraFacing) {
  if (video) video.remove();

  // Nastavíme rozměry videa pro mobil (vysoký formát na výšku displeje) a PC (celé okno) 
  if (isMobileDevice) {
    const vidHeight = window.innerHeight;
    const vidWidth = Math.floor(vidHeight * window.innerWidth / window.innerHeight);
    video = createCapture({
      video: {
        facingMode: cameraFacing,
        width: vidWidth,
        height: vidHeight,
      },
      audio: false,
    }, () => {
      videoPlaying = true;
      screenshotImage = null;
    });
    video.size(vidWidth, vidHeight);
  } else {
    video = createCapture({
      video: {
        facingMode: cameraFacing,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      audio: false,
    }, () => {
      videoPlaying = true;
      screenshotImage = null;
    });
    video.size(window.innerWidth, window.innerHeight);
  }
  video.hide();
}

function setup() {
  isMobileDevice = isMobile();

  // PixelDensity 1 na mobilu (pro výkon), 2 na PC pro více detailu
  pixelDensity(isMobileDevice ? 1 : 2);
  smooth();
  frameRate(60);

  createCanvas(windowWidth, windowHeight);
  detailStep = 1;

  startVideo(facingMode);
}

function draw() {
  background('#9361ff');

  if (screenshotImage) {
    image(screenshotImage, 0, 0, width, height);
    return;
  }

  video.loadPixels();
  loadPixels();

  const w = video.width;
  const h = video.height;

  let scale, offsetX = 0, offsetY = 0;

  if (isMobileDevice) {
    // Máme škálování podle výšky (výška canvas = výška videa), ořežem šířku pokud je širší než canvas
    scale = height / h;
    offsetX = (width - w * scale) / 2; // může být záporné => horizontální ořez
  } else {
    // Na PC contain efekt, celé video se zobrazí, vycentruje se
    const scaleX = width / w;
    const scaleY = height / h;
    scale = Math.min(scaleX, scaleY);
    if (scaleX < scaleY) {
      offsetY = (height - h * scale) / 2;
    } else {
      offsetX = (width - w * scale) / 2;
    }
  }

  noStroke();

  fill('#ff5642');
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      const idx = (y * w + x) * 4;
      const r = video.pixels[idx];
      const g = video.pixels[idx + 1];
      const b = video.pixels[idx + 2];
      const bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
      }
    }
  }

  stroke('#ffff00');
  strokeWeight(0.7);
  noFill();

  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      const idx = (y * w + x) * 4;
      const r = video.pixels[idx];
      const g = video.pixels[idx + 1];
      const b = video.pixels[idx + 2];
      const bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        let edge = false;
        const neighbors = [
          [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]
        ];
        for (let i = 0; i < neighbors.length; i++) {
          const nx = neighbors[i][0];
          const ny = neighbors[i][1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const nidx = (ny * w + nx) * 4;
          const nr = video.pixels[nidx];
          const ng = video.pixels[nidx + 1];
          const nb = video.pixels[nidx + 2];
          const nbright = nr * 0.4 + ng * 0.4 + nb * 0.2;
          if (nbright <= thresholdVal) {
            edge = true;
            break;
          }
        }
        if (edge) {
          rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
        }
      }
    }
  }

  if (isMobileDevice) drawButtons();
}

function drawButtons() {
  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos = height - btnSize - 20;

  fill(255);
  rect(xPos, yPos - btnSize - spacing, btnSize, btnSize, 20);

  fill(0);
  rect(xPos, yPos, btnSize, btnSize, 20);
}

function mousePressed() {
  if (!isMobileDevice) return;

  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos1 = height - btnSize - 20;
  let yPos2 = yPos1 - btnSize - spacing;

  if (
    mouseX >= xPos &&
    mouseX <= xPos + btnSize &&
    mouseY >= yPos2 &&
    mouseY <= yPos2 + btnSize
  ) {
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    startVideo(facingMode);
  } else if (
    mouseX >= xPos &&
    mouseX <= xPos + btnSize &&
    mouseY >= yPos1 &&
    mouseY <= yPos1 + btnSize
  ) {
    if (videoPlaying) {
      screenshotImage = get();
      videoPlaying = false;
      screenshotImage.loadPixels();
      screenshotImage.save('snapshot', 'png');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (isMobileDevice) {
    detailStep = 1;
    if (video) {
      const vidHeight = window.innerHeight;
      const vidWidth = Math.floor(vidHeight * window.innerWidth / window.innerHeight);
      video.size(vidWidth, vidHeight);
    }
  } else {
    detailStep = 1;
    if (video) video.size(windowWidth, windowHeight);
  }
}
