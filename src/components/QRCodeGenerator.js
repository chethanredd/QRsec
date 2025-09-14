import React, { useState, useRef, useEffect } from 'react';
import { Download, Upload, Link, Palette, ImageIcon, Settings, Copy, RefreshCw, FileText, Share2, Zap } from 'lucide-react';
import './QRCodeGenerator.css';

const QRCodeGenerator = () => {
  const [url, setUrl] = useState('https://example.com');
  const [qrColor, setQrColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [overlayImage, setOverlayImage] = useState(null);
  const [overlaySize, setOverlaySize] = useState(20);
  const [qrSize, setQrSize] = useState(400);
  const [errorCorrectionLevel, setErrorCorrectionLevel] = useState('M');
  const [format, setFormat] = useState('PNG');
  const [margin, setMargin] = useState(4);
  const [batchMode, setBatchMode] = useState(false);
  const [batchUrls, setBatchUrls] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQRs, setGeneratedQRs] = useState([]);
  
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const downloadLinkRef = useRef(null);

  // Load QRCode library
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode/1.5.3/qrcode.min.js';
    script.async = true;
    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  const generateQRCode = async (inputUrl = url, canvas = canvasRef.current) => {
    if (!canvas || !window.QRCode || !inputUrl.trim()) return null;

    try {
      setIsGenerating(true);
      const ctx = canvas.getContext('2d');
      
      const qrOptions = {
        errorCorrectionLevel: errorCorrectionLevel,
        type: 'image/png',
        quality: 1,
        margin: margin,
        color: {
          dark: qrColor,
          light: bgColor
        },
        width: qrSize,
        height: qrSize
      };

      await window.QRCode.toCanvas(canvas, inputUrl, qrOptions);

      if (overlayImage && !batchMode) {
        await addOverlayImage(canvas, ctx);
      }

      return canvas.toDataURL(`image/${format.toLowerCase()}`, 1.0);
    } catch (error) {
      console.error('Error generating QR code:', error);
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const addOverlayImage = (canvas, ctx) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const imageSize = (overlaySize / 100) * Math.min(canvas.width, canvas.height) * 0.3;
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(centerX, centerY, imageSize / 2 + 8, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.strokeStyle = '#cccccc';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.drawImage(
          img,
          centerX - imageSize / 2,
          centerY - imageSize / 2,
          imageSize,
          imageSize
        );
        resolve();
      };
      img.src = overlayImage;
    });
  };

  useEffect(() => {
    if (!batchMode) {
      generateQRCode();
    }
  }, [url, qrColor, bgColor, overlayImage, overlaySize, qrSize, errorCorrectionLevel, margin]);

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Image size should be less than 2MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setOverlayImage(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadQRCode = async (dataUrl = null, filename = 'qr-code') => {
    let downloadUrl = dataUrl;
    
    if (!downloadUrl) {
      downloadUrl = await generateQRCode();
    }
    
    if (downloadUrl) {
      const link = downloadLinkRef.current;
      link.href = downloadUrl;
      link.download = `${filename}.${format.toLowerCase()}`;
      link.click();
    }
  };

  const generateBatchQRCodes = async () => {
    const urls = batchUrls.split('\n').filter(url => url.trim());
    if (urls.length === 0) return;

    setIsGenerating(true);
    const results = [];

    for (let i = 0; i < urls.length; i++) {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = qrSize;
      tempCanvas.height = qrSize;
      
      try {
        const dataUrl = await generateQRCode(urls[i].trim(), tempCanvas);
        if (dataUrl) {
          results.push({
            url: urls[i].trim(),
            dataUrl: dataUrl,
            filename: `qr-code-${i + 1}`
          });
        }
      } catch (error) {
        console.error(`Error generating QR for ${urls[i]}:`, error);
      }
    }

    setGeneratedQRs(results);
    setIsGenerating(false);
  };

  const downloadAllQRCodes = async () => {
    for (const qr of generatedQRs) {
      await downloadQRCode(qr.dataUrl, qr.filename);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert('Copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const removeOverlayImage = () => {
    setOverlayImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const presetSizes = [
    { label: 'Small (200px)', value: 200 },
    { label: 'Medium (400px)', value: 400 },
    { label: 'Large (800px)', value: 800 },
    { label: 'Extra Large (1200px)', value: 1200 }
  ];

  return (
    <div className="qr-generator">
      <div className="container">
        {/* Header */}
        <div className="header">
          <div className="header-content">
            <div className="header-icon">
              <Zap size={32} />
            </div>
            <h1 className="main-title">QRsec Generator</h1>
          </div>
          <p className="subtitle">
            Professional-grade QR code generator with advanced customization, batch processing, and multiple export formats
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="mode-toggle-container">
          <div className="mode-toggle">
            <button
              onClick={() => setBatchMode(false)}
              className={`mode-button ${!batchMode ? 'active' : ''}`}
            >
              Single QR Code
            </button>
            <button
              onClick={() => setBatchMode(true)}
              className={`mode-button ${batchMode ? 'active' : ''}`}
            >
              Batch Generation
            </button>
          </div>
        </div>

        <div className="main-content">
          {/* Controls Panel */}
          <div className="controls-panel">
            <div className="panel-header">
              <Settings size={20} />
              <h2>Settings</h2>
            </div>

            {!batchMode ? (
              <div className="form-group">
                <label className="input-label">
                  <Link size={16} />
                  URL or Text
                </label>
                <div className="input-container">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Enter URL or text to encode"
                    className="text-input"
                  />
                  <button
                    onClick={() => copyToClipboard(url)}
                    className="copy-button"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="form-group">
                <label className="input-label">
                  <FileText size={16} />
                  Batch URLs (one per line)
                </label>
                <textarea
                  value={batchUrls}
                  onChange={(e) => setBatchUrls(e.target.value)}
                  placeholder="https://example1.com&#10;https://example2.com&#10;https://example3.com"
                  rows="6"
                  className="textarea-input"
                />
                <p className="url-count">
                  {batchUrls.split('\n').filter(url => url.trim()).length} URLs ready
                </p>
              </div>
            )}

            <div className="color-controls">
              <div className="color-group">
                <label className="input-label">
                  <Palette size={16} />
                  QR Color
                </label>
                <input
                  type="color"
                  value={qrColor}
                  onChange={(e) => setQrColor(e.target.value)}
                  className="color-input"
                />
              </div>

              <div className="color-group">
                <label className="input-label">
                  <Palette size={16} />
                  Background
                </label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="color-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="input-label">Size</label>
              <select
                value={qrSize}
                onChange={(e) => setQrSize(Number(e.target.value))}
                className="select-input"
              >
                {presetSizes.map(size => (
                  <option key={size.value} value={size.value}>
                    {size.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="dual-controls">
              <div className="form-group">
                <label className="input-label">Error Correction</label>
                <select
                  value={errorCorrectionLevel}
                  onChange={(e) => setErrorCorrectionLevel(e.target.value)}
                  className="select-input"
                >
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="select-input"
                >
                  <option value="PNG">PNG</option>
                  <option value="JPEG">JPEG</option>
                  <option value="WEBP">WebP</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="input-label">Margin: {margin}px</label>
              <input
                type="range"
                min="0"
                max="20"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="range-input"
              />
            </div>

            {!batchMode && (
              <div className="form-group">
                <label className="input-label">
                  <ImageIcon size={16} />
                  Overlay Image
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="file-input"
                />
                
                {overlayImage && (
                  <div className="overlay-controls">
                    <div className="overlay-header">
                      <span className="overlay-size">Size: {overlaySize}%</span>
                      <button
                        onClick={removeOverlayImage}
                        className="remove-button"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="50"
                      value={overlaySize}
                      onChange={(e) => setOverlaySize(Number(e.target.value))}
                      className="range-input"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="action-buttons">
              {!batchMode ? (
                <button
                  onClick={() => downloadQRCode()}
                  disabled={isGenerating}
                  className="primary-button"
                >
                  {isGenerating ? (
                    <RefreshCw size={20} className="spinning" />
                  ) : (
                    <Download size={20} />
                  )}
                  Download QR Code
                </button>
              ) : (
                <div className="batch-buttons">
                  <button
                    onClick={generateBatchQRCodes}
                    disabled={isGenerating || !batchUrls.trim()}
                    className="generate-button"
                  >
                    {isGenerating ? (
                      <RefreshCw size={20} className="spinning" />
                    ) : (
                      <Zap size={20} />
                    )}
                    Generate All QR Codes
                  </button>
                  
                  {generatedQRs.length > 0 && (
                    <button
                      onClick={downloadAllQRCodes}
                      className="download-all-button"
                    >
                      <Download size={20} />
                      Download All ({generatedQRs.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Preview Panel */}
          <div className="preview-panel">
            {!batchMode ? (
              <div className="preview-container">
                <h3 className="preview-title">Preview</h3>
                <div className="canvas-container">
                  <canvas
                    ref={canvasRef}
                    className="qr-canvas"
                  />
                </div>
                <div className="preview-info">
                  <div className="info-item">
                    <strong>Size:</strong> {qrSize}×{qrSize}px
                  </div>
                  <div className="info-item">
                    <strong>Format:</strong> {format}
                  </div>
                  <div className="info-item">
                    <strong>Error Correction:</strong> {errorCorrectionLevel}
                  </div>
                  <div className="info-item">
                    <strong>Margin:</strong> {margin}px
                  </div>
                </div>
              </div>
            ) : (
              <div className="batch-container">
                <h3 className="batch-title">Batch Results</h3>
                {generatedQRs.length === 0 ? (
                  <div className="empty-state">
                    <FileText size={64} className="empty-icon" />
                    <p>Generate QR codes to see results here</p>
                  </div>
                ) : (
                  <div className="batch-grid">
                    {generatedQRs.map((qr, index) => (
                      <div key={index} className="batch-item">
                        <img 
                          src={qr.dataUrl} 
                          alt={`QR Code ${index + 1}`}
                          className="batch-qr"
                        />
                        <p className="batch-url" title={qr.url}>
                          {qr.url}
                        </p>
                        <button
                          onClick={() => downloadQRCode(qr.dataUrl, qr.filename)}
                          className="batch-download"
                        >
                          Download
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tips Section */}
        <div className="tips-section">
          <div className="tip-card best-practices">
            <h3 className="tip-title">
              <Share2 size={20} />
              Best Practices
            </h3>
            <ul className="tip-list">
              <li>Use high error correction for damaged environments</li>
              <li>Keep overlay images under 30% for better scanning</li>
              <li>Test with multiple QR scanners before deployment</li>
              <li>Use high contrast colors for outdoor usage</li>
            </ul>
          </div>

          <div className="tip-card pro-features">
            <h3 className="tip-title">
              <Zap size={20} />
              Pro Features
            </h3>
            <ul className="tip-list">
              <li>Batch generation for multiple URLs</li>
              <li>Multiple export formats (PNG, JPEG, WebP)</li>
              <li>Customizable error correction levels</li>
              <li>Professional overlay image support</li>
            </ul>
          </div>
        </div>

        <a ref={downloadLinkRef} style={{ display: 'none' }} />
      </div>
    </div>
  );
};

export default QRCodeGenerator;