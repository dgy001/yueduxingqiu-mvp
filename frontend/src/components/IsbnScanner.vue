<template>
  <div class="scanner">
    <!-- 状态显示 - 极简设计 -->
    <div v-if="status.type === 'info'" class="status info">
      <div v-if="status.isLoading" class="loading-dot"></div>
      <span>{{ status.message }}</span>
    </div>
    
    <div v-else-if="status.type === 'success'" class="status success">
      <div class="success-dot"></div>
      <span>{{ status.message }}</span>
    </div>
    
    <div v-else-if="status.type === 'error'" class="status error">
      <div class="error-dot"></div>
      <span>{{ status.message }}</span>
      <button 
        v-if="status.canRetry"
        @click="attemptRecovery" 
        class="retry-button"
      >
        重试
      </button>
    </div>

    <!-- 视频预览区域 -->
    <div v-show="showVideoFeed" class="video-container">
      <video 
        ref="videoElement" 
        autoplay 
        playsinline 
        class="scanner-video"
      ></video>
      <div class="scan-overlay">
        <div class="scan-frame"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, reactive } from 'vue';
import { BrowserMultiFormatReader, NotFoundException, ChecksumException, FormatException, BarcodeFormat } from '@zxing/library';

const props = defineProps({
  isActive: Boolean 
});

const emit = defineEmits([
  'isbn-found', 'scan-error',
  'permission-status', 'camera-status', 'scanning-status' 
]);

const videoElement = ref(null);
const codeReader = ref(null);
const selectedDeviceId = ref(undefined);
const internalScanActive = ref(false);

const status = reactive({
  message: '初始化扫描器...',
  type: 'info',
  isLoading: true,
  canRetry: false,
});
const showVideoFeed = ref(false);

const setStatus = (message, type = 'info', isLoading = false, canRetry = false) => {
  status.message = message;
  status.type = type;
  status.isLoading = isLoading;
  status.canRetry = canRetry;
  console.log(`Scanner Status: [${type}] ${message}`);
};

const initScanner = () => {
  codeReader.value = new BrowserMultiFormatReader(null, {
    decodeAllFormats: false,
    formats: [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128],
    tryHarder: true,
  });
  setStatus('扫描器已初始化', 'info', false);
};

const requestAndVerifyPermission = async () => {
  setStatus('请求摄像头权限...', 'info', true);
  emit('permission-status', { state: 'requesting' });
  try {
    const permissions = await navigator.permissions.query({ name: 'camera' });
    if (permissions.state === 'granted') {
      setStatus('摄像头权限已获取', 'success');
      emit('permission-status', { state: 'granted' });
      return true;
    }
    if (permissions.state === 'denied') {
      setStatus('摄像头权限已被拒绝，请在浏览器设置中允许', 'error', false, false);
      emit('permission-status', { state: 'denied', error: status.message });
      return false;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach(track => track.stop());
    setStatus('摄像头权限已获取', 'success');
    emit('permission-status', { state: 'granted' });
    return true;
  } catch (err) {
    const msg = err.name === 'NotAllowedError' ? '用户拒绝了摄像头权限' : `获取摄像头权限失败: ${err.message}`;
    setStatus(msg, 'error', false, err.name !== 'NotAllowedError');
    emit('permission-status', { state: 'denied', error: msg });
    return false;
  }
};

const startVideoScan = async () => {
  if (!codeReader.value || !videoElement.value) {
    setStatus('扫描器未就绪', 'error');
    emit('camera-status', { state: 'error', error: 'Scanner not ready.' });
    return;
  }

  setStatus('启动摄像头...', 'info', true);
  emit('camera-status', { state: 'starting' });
  showVideoFeed.value = true;

  try {
    internalScanActive.value = true;
    await codeReader.value.decodeFromVideoDevice(selectedDeviceId.value, videoElement.value, (result, err, controls) => {
      if (!internalScanActive.value || !props.isActive) {
        if (controls && typeof controls.stop === 'function') controls.stop();
        return;
      }
      if (result) {
        const scannedText = result.getText();
        const format = result.getBarcodeFormat();
        if (format === BarcodeFormat.EAN_13 && (scannedText.startsWith('978') || scannedText.startsWith('979'))) {
          setStatus(`ISBN已捕获: ${scannedText}`, 'success');
          internalScanActive.value = false;
          if (controls && typeof controls.stop === 'function') {
            controls.stop();
          }
          emit('isbn-found', scannedText);
        }
      }
    });
    
    if (props.isActive && internalScanActive.value) {
        setStatus('请对准条形码扫描', 'info');
        emit('camera-status', { state: 'started' });
        emit('scanning-status', { state: 'active' });
    }
  } catch (decodeErr) {
    const msg = `启动摄像头失败: ${decodeErr.name === 'NotReadableError' ? '摄像头可能被占用' : decodeErr.message}`;
    setStatus(msg, 'error', false, true);
    showVideoFeed.value = false;
    internalScanActive.value = false;
    emit('camera-status', { state: 'error', error: msg });
  }
};

const stopVideoScan = () => {
  if (codeReader.value) {
    codeReader.value.reset();
  }
  internalScanActive.value = false;
  showVideoFeed.value = false;
  setStatus('扫描已停止', 'info');
  emit('scanning-status', { state: 'stopped' });
};

const attemptRecovery = async () => {
    if (status.message.includes("权限")) {
        const permissionGranted = await requestAndVerifyPermission();
        if (permissionGranted && props.isActive) {
            await startVideoScan();
        }
    } else if (status.message.includes("启动摄像头失败") && props.isActive) {
        await startVideoScan();
    } else {
        const permissionGranted = await requestAndVerifyPermission();
        if (permissionGranted && props.isActive) {
            await startVideoScan();
        }
    }
};

watch(() => props.isActive, async (newValue) => {
  if (newValue) {
    const hasPermission = await requestAndVerifyPermission();
    if (hasPermission) {
      await startVideoScan();
    }
  } else {
    stopVideoScan();
  }
}, { immediate: false });

onMounted(() => {
  initScanner();
  if (props.isActive) {
    requestAndVerifyPermission().then(granted => {
      if (granted) startVideoScan();
    });
  } else {
    setStatus('扫描器就绪', 'info');
  }
});

onBeforeUnmount(() => {
  stopVideoScan();
});

</script>

<style scoped>
.scanner {
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 1px;
  overflow: hidden;
}

/* 状态显示 */
.status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px 24px;
  font-size: 14px;
  font-weight: 300;
  letter-spacing: 0.3px;
  border-bottom: 1px solid #f8f8f8;
}

.status.info {
  color: #666;
  background: #fafafa;
}

.status.success {
  color: #52c41a;
  background: #f6ffed;
}

.status.error {
  color: #ff4d4f;
  background: #fff2f0;
}

/* 状态指示点 */
.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #666;
  animation: pulse 1.5s ease-in-out infinite;
}

.success-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #52c41a;
}

.error-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ff4d4f;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.4;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}

/* 重试按钮 */
.retry-button {
  padding: 6px 16px;
  border: 1px solid #ff4d4f;
  border-radius: 1px;
  background: transparent;
  color: #ff4d4f;
  font-size: 12px;
  font-weight: 300;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.retry-button:hover {
  background: #ff4d4f;
  color: white;
}

/* 视频容器 */
.video-container {
  position: relative;
  width: 100%;
  height: 300px;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.scanner-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 扫描框覆盖层 */
.scan-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.scan-frame {
  width: 200px;
  height: 120px;
  border: 2px solid white;
  border-radius: 4px;
  position: relative;
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.3);
}

.scan-frame::before,
.scan-frame::after {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  border: 3px solid #52c41a;
}

.scan-frame::before {
  top: -3px;
  left: -3px;
  border-right: none;
  border-bottom: none;
}

.scan-frame::after {
  bottom: -3px;
  right: -3px;
  border-left: none;
  border-top: none;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .video-container {
    height: 250px;
  }
  
  .scan-frame {
    width: 160px;
    height: 100px;
  }
  
  .status {
    padding: 16px 20px;
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .video-container {
    height: 200px;
  }
  
  .scan-frame {
    width: 140px;
    height: 80px;
  }
  
  .status {
    padding: 14px 16px;
    font-size: 12px;
  }
}
</style> 