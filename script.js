const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('canvas');
const canvasCtx = canvasElement.getContext('2d');
const fingerCountDisplay = document.getElementById('finger-count-display');
const loader = document.getElementById('loader');
const errorElement = document.getElementById('error');

const mpHands = window.Hands;
const drawingUtils = window.DrawingUtils;

const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

canvasElement.width = VIDEO_WIDTH;
canvasElement.height = VIDEO_HEIGHT;
function countFingers(landmarks) {
    const fingerTips = [4, 8, 12, 16, 20];
    const fingers = [];

    if (landmarks[fingerTips[0]].x < landmarks[fingerTips[0] - 1].x) {
        fingers.push(1);
    } else {
        fingers.push(0);
    }
    
    for (let i = 1; i < fingerTips.length; i++) {
        if (landmarks[fingerTips[i]].y < landmarks[fingerTips[i] - 2].y) {
            fingers.push(1);
        } else {
            fingers.push(0);
        }
    }
    return fingers.filter(Boolean).length;
}

function onResults(results) {
    loader.style.display = 'none';
    canvasElement.style.display = 'block';
    fingerCountDisplay.style.display = 'block';

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    canvasCtx.translate(canvasElement.width, 0);
    canvasCtx.scale(-1, 1);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.restore(); 

    let fingerCount = 0;

    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            drawingUtils.drawConnectors(canvasCtx, landmarks, mpHands.HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 3 });
            drawingUtils.drawLandmarks(canvasCtx, landmarks, { color: '#FF0000', lineWidth: 1, radius: 4 });

            fingerCount = countFingers(landmarks);
        }
    }

    fingerCountDisplay.textContent = `Fingers: ${fingerCount}`;
}


const hands = new mpHands.Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`;
    }
});
hands.setOptions({
    maxNumHands: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.5
});
hands.onResults(onResults);

async function sendToMediaPipe() {
    if (videoElement.readyState < 2 || videoElement.paused || videoElement.ended) {
        requestAnimationFrame(sendToMediaPipe);
        return;
    }

    await hands.send({ image: videoElement });

    requestAnimationFrame(sendToMediaPipe);
}

async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'user', 
                width: VIDEO_WIDTH, 
                height: VIDEO_HEIGHT 
            } 
        });
        videoElement.srcObject = stream;
        
        await new Promise((resolve) => {
            videoElement.onloadedmetadata = () => {
                resolve();
            };
        });
        
        setTimeout(() => {
            videoElement.play().then(() => {
                sendToMediaPipe();
            }).catch(e => {
                console.error("Video Playback Failed:", e);
                loader.textContent = 'Autoplay blocked. Please refresh and click on the screen.';
            });
        }, 100);

    } catch (e) {
        console.error("Error accessing camera:", e);
        loader.style.display = 'none';
        errorElement.style.display = 'block';
    }
}

window.onload = startCamera;
