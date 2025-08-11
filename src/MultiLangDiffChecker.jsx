import React, { useState, useEffect, useCallback } from 'react';
import {
  Copy,
  Download,
  Upload,
  RotateCcw,
  Eye,
  EyeOff,
  Smartphone,
  Monitor,
  FileText,
  Zap
} from 'lucide-react';
import MonacoEditor from '@monaco-editor/react';
import "./bhaiChecker.css";

const LANGUAGE_OPTIONS = [
  { label: "Plain Text", value: "plaintext" },
  { label: "JavaScript", value: "javascript" },
  { label: "Python", value: "python" },
  { label: "HTML", value: "html" },
  { label: "CSS", value: "css" },
  { label: "JSON", value: "json" },
  { label: "TypeScript", value: "typescript" },
  { label: "C++", value: "cpp" },
  { label: "Java", value: "java" },
  { label: "C#", value: "csharp" },
  {label: "Ruby", value: "ruby" },
  { label: "PHP", value: "php" },
  { label: "Go", value: "go" },
  { label: "Swift", value: "swift" },
  { label: "Kotlin", value: "kotlin" }
  // Add more as needed
];

const BhaiChecker = () => {
  const [leftText, setLeftText] = useState('');
  const [rightText, setRightText] = useState('');
  const [diffResult, setDiffResult] = useState([]);
  const [comparisonMode, setComparisonMode] = useState('characters');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const [language, setLanguage] = useState('plaintext');

  // Check for mobile view
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Improved diff algorithm
  const computeDiff = useCallback((text1, text2) => {
    if (!text1 && !text2) return [];

    let processedText1 = text1;
    let processedText2 = text2;

    if (ignoreCase) {
      processedText1 = text1.toLowerCase();
      processedText2 = text2.toLowerCase();
    }

    if (ignoreWhitespace) {
      processedText1 = processedText1.replace(/\s+/g, ' ').trim();
      processedText2 = processedText2.replace(/\s+/g, ' ').trim();
    }

    let units1, units2;
    switch (comparisonMode) {
      case 'words':
        units1 = processedText1.split(/\s+/).filter(word => word);
        units2 = processedText2.split(/\s+/).filter(word => word);
        break;
      case 'lines':
        units1 = processedText1.split('\n');
        units2 = processedText2.split('\n');
        break;
      default:
        units1 = processedText1.split('');
        units2 = processedText2.split('');
    }

    return diffArrays(units1, units2);
  }, [comparisonMode, ignoreCase, ignoreWhitespace]);

  // Optimized LCS-based diff algorithm
  const diffArrays = (arr1, arr2) => {
    const m = arr1.length;
    const n = arr2.length;

    if (m === 0) return arr2.map(value => ({ type: 'added', value }));
    if (n === 0) return arr1.map(value => ({ type: 'removed', value }));

    const lcs = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (arr1[i - 1] === arr2[j - 1]) {
          lcs[i][j] = lcs[i - 1][j - 1] + 1;
        } else {
          lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
        }
      }
    }

    const result = [];
    let i = m, j = n;

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && arr1[i - 1] === arr2[j - 1]) {
        result.unshift({ type: 'equal', value: arr1[i - 1] });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
        result.unshift({ type: 'added', value: arr2[j - 1] });
        j--;
      } else if (i > 0) {
        result.unshift({ type: 'removed', value: arr1[i - 1] });
        i--;
      }
    }

    return result;
  };

  useEffect(() => {
    if (leftText || rightText) {
      const diff = computeDiff(leftText, rightText);
      setDiffResult(diff);
    } else {
      setDiffResult([]);
    }
  }, [leftText, rightText, computeDiff]);

  const handleFileUpload = (side, event) => {
    const file = event.target.files[0];
    if (file && file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (side === 'left') {
          setLeftText(e.target.result);
        } else {
          setRightText(e.target.result);
        }
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert('Text copied to clipboard! 📋');
    } catch (err) {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert('Text copied to clipboard! 📋');
    }
  };

  const downloadText = (text, filename) => {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const clearAll = () => {
    setLeftText('');
    setRightText('');
    setDiffResult([]);
  };

  const getStats = () => {
    const added = diffResult.filter(item => item.type === 'added').length;
    const removed = diffResult.filter(item => item.type === 'removed').length;
    const unchanged = diffResult.filter(item => item.type === 'equal').length;

    const addedPercent = diffResult.length ? ((added / diffResult.length) * 100).toFixed(1) : 0;
    const removedPercent = diffResult.length ? ((removed / diffResult.length) * 100).toFixed(1) : 0;

    return { added, removed, unchanged, total: diffResult.length, addedPercent, removedPercent };
  };

  const renderDiffText = (side) => {
    const isLeft = side === 'left';
    let content = [];
    let currentGroup = [];
    let currentType = null;

    diffResult.forEach((item, index) => {
      // For left side, show removed and equal
      // For right side, show added and equal
      const shouldShow = isLeft ?
        (item.type === 'removed' || item.type === 'equal') :
        (item.type === 'added' || item.type === 'equal');

      if (shouldShow) {
        if (item.type !== currentType) {
          if (currentGroup.length > 0) {
            content.push({
              type: currentType,
              content: currentGroup.join(''),
              key: `group-${content.length}`
            });
          }
          currentGroup = [];
          currentType = item.type;
        }

        const value = comparisonMode === 'lines' ? item.value + '\n' :
          comparisonMode === 'words' ? item.value + ' ' : item.value;
        currentGroup.push(value);
      }
    });

    // Add the last group
    if (currentGroup.length > 0) {
      content.push({
        type: currentType,
        content: currentGroup.join(''),
        key: `group-${content.length}`
      });
    }

    return content.map(group => (
      <span
        key={group.key}
        className={`diff-chunk ${group.type}`}
      >
        {group.content}
      </span>
    ));
  };

  const stats = getStats();

  return (
    <div className="bhai-checker">
      <div className="container">
        {/* Header */}
        <header className="header">
          <h1 className="title">
            <Zap className="title-icon" />
            BhaiChecker
          </h1>
          <p className="subtitle">
            Advanced Text Comparison Tool - Compare Files Like a Pro! 🚀
          </p>
        </header>

        {/* Controls */}
        <div className="control-panel">
          <div className="controls-grid">
            {/* Comparison Mode */}
            <div className="control-group">
              <label className="control-label">Compare by:</label>
              <div className="button-group">
                {['characters', 'words', 'lines'].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setComparisonMode(mode)}
                    className={`btn ${comparisonMode === mode ? 'btn-active' : 'btn-secondary'}`}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Options */}
            <div className="control-group">
              <label className="control-label">Options:</label>
              <div className="button-group">
                <button
                  onClick={() => setIgnoreCase(!ignoreCase)}
                  className={`btn ${ignoreCase ? 'btn-active' : 'btn-secondary'}`}
                >
                  Ignore Case
                </button>
                <button
                  onClick={() => setIgnoreWhitespace(!ignoreWhitespace)}
                  className={`btn ${ignoreWhitespace ? 'btn-active' : 'btn-secondary'}`}
                >
                  Ignore Spaces
                </button>
              </div>
            </div>

            {/* Language Selection */}
            <div className="control-group">
              <label className="control-label">Language:</label>
              <select
                className="language-select"
                value={language}
                onChange={e => setLanguage(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Actions */}
            <div className="control-group">
              <label className="control-label">Actions:</label>
              <div className="button-group">
                <button
                  onClick={() => setShowStats(!showStats)}
                  className="btn btn-info"
                >
                  {showStats ? <EyeOff size={16} /> : <Eye size={16} />}
                  Stats
                </button>
                <button
                  onClick={clearAll}
                  className="btn btn-danger"
                >
                  <RotateCcw size={16} />
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Panel */}
        {showStats && diffResult.length > 0 && (
          <div className="stats-panel">
            <div className="stats-grid">
              <div className="stat-card stat-removed">
                <div className="stat-number">{stats.removed}</div>
                <div className="stat-label">Removed ({stats.removedPercent}%)</div>
              </div>
              <div className="stat-card stat-added">
                <div className="stat-number">{stats.added}</div>
                <div className="stat-label">Added ({stats.addedPercent}%)</div>
              </div>
              <div className="stat-card stat-unchanged">
                <div className="stat-number">{stats.unchanged}</div>
                <div className="stat-label">Unchanged</div>
              </div>
              <div className="stat-card stat-total">
                <div className="stat-number">{stats.total}</div>
                <div className="stat-label">Total Units</div>
              </div>
            </div>
          </div>
        )}

        {/* Input Section */}
        <div className="input-section">
          {/* Left Input */}
          <div className="input-panel">
            <div className="input-header">
              <h3 className="input-title">
                <FileText size={18} />
                Original Text
              </h3>
              <div className="input-actions">
                <input
                  type="file"
                  accept=".txt"
                  onChange={(e) => handleFileUpload('left', e)}
                  className="file-input"
                  id="upload-left"
                />
                <label htmlFor="upload-left" className="icon-btn" title="Upload file">
                  <Upload size={16} />
                </label>
                <button
                  onClick={() => copyToClipboard(leftText)}
                  className="icon-btn"
                  disabled={!leftText}
                  title="Copy text"
                >
                  <Copy size={16} />
                </button>
                <button
                  onClick={() => downloadText(leftText, 'original.txt')}
                  className="icon-btn"
                  disabled={!leftText}
                  title="Download text"
                >
                  <Download size={16} />
                </button>
              </div>
            </div>
            <div className="editor-wrapper">
              <MonacoEditor
                className='text-input text-input-left'
                language={language}
                value={leftText}
                onChange={(value) => setLeftText(value ?? '')}
                theme="vs-light"
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  fontFamily: 'Fira Mono, monospace',
                }}
              />
            </div>
          </div>

          {/* Right Input */}
          <div className="input-panel">
            <div className="input-header">
              <h3 className="input-title">
                <FileText size={18} />
                Modified Text
              </h3>
              <div className="input-actions">
                <input
                  type="file"
                  accept=".txt"
                  onChange={(e) => handleFileUpload('right', e)}
                  className="file-input"
                  id="upload-right"
                />
                <label htmlFor="upload-right" className="icon-btn" title="Upload file">
                  <Upload size={16} />
                </label>
                <button
                  onClick={() => copyToClipboard(rightText)}
                  className="icon-btn"
                  disabled={!rightText}
                  title="Copy text"
                >
                  <Copy size={16} />
                </button>
                <button
                  onClick={() => downloadText(rightText, 'modified.txt')}
                  className="icon-btn"
                  disabled={!rightText}
                  title="Download text"
                >
                  <Download size={16} />
                </button>
              </div>
            </div>
            <div className="editor-wrapper">
              <MonacoEditor
                className='text-input text-input-right'
                language={language}
                value={rightText}
                onChange={(value) => setRightText(value ?? '')}
                theme="vs-light"
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  fontFamily: 'Fira Mono, monospace',
                }}
              />
            </div>
          </div>
        </div>

        {/* Diff Results */}
        {diffResult.length > 0 && (
          <div className="diff-panel">
            <h3 className="diff-header">
              <span>Comparison Results</span>
              {isMobileView ? <Smartphone size={20} /> : <Monitor size={20} />}
            </h3>
            <div className="diff-grid">
              <div className="diff-section diff-section-removed">
                <h4 className="diff-section-title">
                  <span className="status-dot status-removed"></span>
                  Removed (-)
                </h4>
                <div className="diff-content">
                  {renderDiffText('left')}
                </div>
              </div>
              <div className="diff-section diff-section-added">
                <h4 className="diff-section-title">
                  <span className="status-dot status-added"></span>
                  Added (+)
                </h4>
                <div className="diff-content">
                  {renderDiffText('right')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!leftText && !rightText && (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3 className="empty-title">Ready to Compare!</h3>
            <p className="empty-text">
              Add some text to both boxes above or upload .txt files to see the magic happen
            </p>
          </div>
        )}

        {/* Footer */}
        <footer className="footer">
          <span>Made with</span>
          <span className="heart">❤️</span>
          <span>for comparing text like a true bhai!</span>
        </footer>
      </div>
    </div>
  );
};

export default BhaiChecker;