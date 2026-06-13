const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const { chromium } = require('playwright');
const { PDFParse } = require('pdf-parse');

(async () => {
  try {
    const mdPath = path.join(__dirname, 'thesis.md');
    const pdfDir = path.join(__dirname, '..', 'pdf');
    const tempPdfPath = path.join(pdfDir, 'temp_thesis.pdf');
    const finalPdfPath = path.join(pdfDir, 'thesis.pdf');

    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }

    const mdContent = fs.readFileSync(mdPath, 'utf8');

    // 1. Extract headings for TOC
    const headings = [];
    const lines = mdContent.split('\n');
    let inTOC = false;
    for (let line of lines) {
      if (line.startsWith('## Table of Contents')) {
        inTOC = true;
        continue;
      }
      if (inTOC && line.startsWith('## ')) {
        inTOC = false; // exited TOC
      }
      if (inTOC) continue; // skip lines inside the TOC block of thesis.md

      if (line.startsWith('## ')) {
        const text = line.replace(/^## /, '').trim();
        if (text === 'Cover Page' || text === 'Table of Contents') continue;
        headings.push({
          text,
          level: 2,
          id: text.toLowerCase().replace(/[^\w\s\-]+/g, '').trim().replace(/\s+/g, '-')
        });
      } else if (line.startsWith('### ')) {
        const text = line.replace(/^### /, '').trim();
        const chMatch = text.match(/^(\d+)\.\d+/);
        if (chMatch) {
          const chapterNum = parseInt(chMatch[1], 10);
          if (chapterNum >= 17) {
            continue;
          }
        }
        headings.push({
          text,
          level: 3,
          id: text.toLowerCase().replace(/[^\w\s\-]+/g, '').trim().replace(/\s+/g, '-')
        });
      }
    }

    console.log(`Extracted ${headings.length} headings for TOC.`);

    // 2. Custom Marked configuration with heading IDs
    marked.use({
      renderer: {
        heading({ tokens, depth }) {
          const text = this.parser.parseInline(tokens);
          const id = text.toLowerCase().replace(/[^\w\s\-]+/g, '').trim().replace(/\s+/g, '-');
          return `<h${depth} id="${id}">${text}</h${depth}>\n`;
        }
      }
    });

    let htmlBody = marked.parse(mdContent);

    // Convert cover logos to base64
    const cisLogoPath = path.join(__dirname, '..', 'images', 'cis_logo.png');
    const ministryLogoPath = path.join(__dirname, '..', 'images', 'ministry_logo.png');

    let cisLogoBase64 = '';
    let ministryLogoBase64 = '';

    if (fs.existsSync(cisLogoPath)) {
      cisLogoBase64 = 'data:image/png;base64,' + fs.readFileSync(cisLogoPath, 'base64');
    } else {
      console.warn('CIS logo not found at:', cisLogoPath);
    }
    if (fs.existsSync(ministryLogoPath)) {
      ministryLogoBase64 = 'data:image/png;base64,' + fs.readFileSync(ministryLogoPath, 'base64');
    } else {
      console.warn('Ministry logo not found at:', ministryLogoPath);
    }

    // Replace all image tags in body with base64 data URIs
    htmlBody = htmlBody.replace(/<img[^>]+src="([^">]+)"/g, (match, src) => {
      try {
        let absPath;
        if (src.startsWith('..')) {
          absPath = path.join(__dirname, '..', src.substring(3)); // convert relative docs paths
        } else {
          absPath = path.join(__dirname, src);
        }

        if (fs.existsSync(absPath)) {
          const ext = path.extname(absPath).substring(1);
          const base64 = fs.readFileSync(absPath, 'base64');
          return match.replace(src, 'data:image/' + ext + ';base64,' + base64);
        } else {
          console.warn('Image not found:', absPath);
          return match;
        }
      } catch (err) {
        console.error('Error converting image:', src, err);
        return match;
      }
    });

    // Extract Cover Page and replace it with custom HTML
    const ackMatch = htmlBody.match(/<h2[^>]*id="acknowledgment"[^>]*>Acknowledgment<\/h2>|<h2[^>]*>Acknowledgment<\/h2>/i);
    if (!ackMatch) {
      throw new Error("Could not find Acknowledgment section");
    }
    const ackIndex = htmlBody.indexOf(ackMatch[0]);
    let restHtml = htmlBody.substring(ackIndex);

    // Replace the Markdown Table of Contents with a placeholder div
    restHtml = restHtml.replace(/<h2[^>]*id="table-of-contents"[^>]*>Table of Contents<\/h2>[\s\S]*?(?=<h2[^>]*id="table-of-figures")/i, '<div id="table-of-contents-placeholder"></div>');

    // Custom Cover Page
    const coverHtml = `
      <div class="cover-page">
        <div class="academic-header">
          <div class="header-left">
            <img src="${ministryLogoBase64}" class="ministry-logo" alt="Ministry Logo" />
            <div class="institution-details">
              <span class="inst-line1">Ministry of Higher Education</span>
              <span class="inst-line2">New Cairo Academy</span>
              <span class="inst-line3">The Higher Institute of Computer Sciences and Information Systems</span>
            </div>
          </div>
          <div class="header-right">
            <img src="${cisLogoBase64}" class="cis-logo" alt="CIS Logo" />
          </div>
        </div>
        
        <div class="header-divider-container">
          <div class="header-divider-line line-thick"></div>
          <div class="header-divider-line line-thin"></div>
        </div>

        <div class="cover-body">
          <div class="project-tag">Graduation Project Thesis</div>
          <h1 class="project-title">MIND CARE</h1>
          <h2 class="project-subtitle">AI-Assisted Mental Care, Research, and Personal Health Support Platform</h2>
          
          <div class="project-meta-box">
            <div class="meta-row">
              <span class="meta-label">Supervisor:</span>
              <span class="meta-value">Dr. Neveen Samy</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Faculty:</span>
              <span class="meta-value">The Higher Institute of Computer Sciences and Information Systems</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Department:</span>
              <span class="meta-value">Computer Science Department</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Academic Year:</span>
              <span class="meta-value">2025 – 2026</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Country:</span>
              <span class="meta-value">Arab Republic of Egypt</span>
            </div>
          </div>

          <div class="students-section">
            <h3 class="students-title">Prepared by (Student Team):</h3>
            <table class="students-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Student ID</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>محمد عبدالعظيم الحسيني السيد</td><td>C2201137</td></tr>
                <tr><td>محمد اكمل محمد فؤاد</td><td>C2200131</td></tr>
                <tr><td>عبدالعزيز فهمي ابوالفتوح فهمي</td><td>C2200041</td></tr>
                <tr><td>احمد رزق علي مسعود</td><td>C2200144</td></tr>
                <tr><td>محمد يوسف حلمي اللمعي</td><td>C2200430</td></tr>
                <tr><td>عبدالله السيد عبدالوهاب السيد</td><td>C2200358</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="page-break"></div>
    `;

    // 3. Build HTML templates with placeholders for TOC
    const buildHTML = (tocHtml) => {
      const fullBody = coverHtml + restHtml.replace('<div id="table-of-contents-placeholder"></div>', tocHtml);
      return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap");
    
    html, body {
      margin: 0;
      padding: 0;
      background-color: #ffffff;
    }
    body { 
      font-family: "Inter", "Helvetica Neue", Arial, sans-serif; 
      line-height: 1.7; 
      color: #1e293b; 
      font-size: 11pt;
      text-align: justify;
    }
    
    @page {
      size: A4;
      margin: 2.54cm;
    }
    
    @page cover-page-layout {
      margin: 0;
    }
    
    .cover-page {
      page: cover-page-layout;
      box-sizing: border-box;
      width: 210mm;
      height: 297mm;
      padding: 20mm 25mm 20mm 25mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background-color: #ffffff;
    }
    .academic-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 15px;
      max-width: 75%;
    }
    .ministry-logo {
      height: 70px;
      width: auto;
      object-fit: contain;
    }
    .cis-logo {
      height: 70px;
      width: auto;
      object-fit: contain;
    }
    .institution-details {
      display: flex;
      flex-direction: column;
      text-align: left;
    }
    .inst-line1 {
      font-size: 10pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .inst-line2 {
      font-size: 9pt;
      font-weight: 600;
      color: #475569;
      margin-top: 2px;
    }
    .inst-line3 {
      font-size: 8pt;
      font-weight: 500;
      color: #64748b;
      margin-top: 1px;
      line-height: 1.3;
    }
    .header-divider-container {
      margin-top: 15px;
      margin-bottom: 25px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .header-divider-line {
      width: 100%;
    }
    .line-thick {
      height: 3px;
      background-color: #1e3a8a;
    }
    .line-thin {
      height: 1px;
      background-color: #3b82f6;
    }
    .cover-body {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex-grow: 1;
      justify-content: center;
    }
    .project-tag {
      font-size: 10pt;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: #2563eb;
      margin-bottom: 15px;
      border-bottom: 2px solid #2563eb;
      padding-bottom: 3px;
      display: inline-block;
    }
    .project-title {
      font-size: 32pt !important;
      font-weight: 800 !important;
      color: #1e3a8a !important;
      text-align: center !important;
      line-height: 1.15 !important;
      margin-top: 0 !important;
      margin-bottom: 12px !important;
      border-bottom: none !important;
      padding-bottom: 0 !important;
      letter-spacing: -0.02em;
    }
    .project-subtitle {
      font-size: 14pt !important;
      font-weight: 500 !important;
      color: #475569 !important;
      text-align: center !important;
      max-width: 95%;
      margin-bottom: 30px !important;
      line-height: 1.45 !important;
      border-bottom: none !important;
      padding-bottom: 0 !important;
    }
    .project-meta-box {
      width: 95%;
      background-color: #f8fafc;
      border-left: 4px solid #1e3a8a;
      border-radius: 4px;
      padding: 16px 20px;
      margin-bottom: 25px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: inset 0 0 0 1px rgba(0,0,0,0.01);
    }
    .meta-row {
      display: flex;
      justify-content: flex-start;
      align-items: baseline;
      font-size: 10pt;
    }
    .meta-label {
      font-weight: 700;
      color: #1e3a8a;
      min-width: 110px;
    }
    .meta-value {
      color: #334155;
      font-weight: 500;
    }
    .students-section {
      width: 95%;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .students-title {
      font-size: 10.5pt !important;
      font-weight: 700 !important;
      color: #0f172a !important;
      margin-top: 0 !important;
      margin-bottom: 4px !important;
      border-bottom: none !important;
    }
    .students-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0 !important;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
      border-radius: 6px;
      overflow: hidden;
    }
    .students-table th {
      background-color: #1e3a8a !important;
      color: #ffffff !important;
      font-weight: 600;
      padding: 6px 12px;
      font-size: 9pt;
      border: none;
      text-align: left;
    }
    .students-table td {
      padding: 6px 12px;
      font-size: 9pt;
      border-bottom: 1px solid #e2e8f0;
      color: #334155;
    }
    .students-table tr:last-child td {
      border-bottom: none;
    }
    .students-table tr:nth-child(even) {
      background-color: #f8fafc;
    }
    
    h1, h2, h3, h4, h5 { 
      color: #0f172a; 
      margin-top: 1.8em; 
      margin-bottom: 0.6em; 
      page-break-after: avoid; 
      font-weight: 700;
      line-height: 1.3;
    }
    h1 { 
      font-size: 22pt; 
      border-bottom: 2.5px solid #2563eb; 
      padding-bottom: 0.3em; 
      color: #1e3a8a;
    }
    h2 { 
      font-size: 16pt; 
      border-bottom: 1px solid #e2e8f0; 
      padding-bottom: 0.3em; 
      color: #1d4ed8;
      page-break-before: always;
    }
    h3 { font-size: 13pt; color: #1e40af; }
    p { margin-bottom: 1.2em; text-indent: 0.5in; }
    p:first-of-type, li p, td p { text-indent: 0; }
    
    .image-container {
      text-align: center;
      margin: 2em 0;
      page-break-inside: avoid;
    }
    img { 
      max-width: 90%; 
      max-height: 380px; 
      border-radius: 6px; 
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08); 
      border: 1px solid #e2e8f0; 
      display: block;
      margin: 0 auto;
    }
    
    pre { 
      background: #f8fafc; 
      padding: 12px 18px; 
      border-radius: 6px; 
      border: 1px solid #cbd5e1; 
      overflow-x: auto; 
      page-break-inside: avoid; 
      font-size: 9pt;
      line-height: 1.45;
      margin: 1.5em 0;
    }
    code { 
      font-family: "Cascadia Code", "Fira Code", Consolas, monospace; 
      background: #f1f5f9; 
      padding: 2px 5px; 
      border-radius: 3px; 
      color: #db2777;
      font-size: 0.9em;
    }
    pre code { background: none; color: #334155; padding: 0; font-size: inherit; }
    
    table { 
      border-collapse: collapse; 
      width: 100%; 
      margin: 1.8em 0; 
      page-break-inside: avoid; 
      font-size: 9.5pt;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }
    th, td { 
      border: 1px solid #cbd5e1; 
      padding: 10px 14px; 
      text-align: left; 
    }
    th { 
      background-color: #f1f5f9; 
      color: #0f172a; 
      font-weight: 600;
    }
    tr:nth-child(even) { background-color: #f8fafc; }
    
    .page-break { page-break-before: always; }
    
    blockquote {
      border-left: 4px solid #3b82f6;
      margin: 1.5em 0;
      padding: 0.6em 0 0.6em 1.2em;
      background-color: #eff6ff;
      color: #1e3a8a;
      border-radius: 0 6px 6px 0;
      font-style: italic;
    }
    ul, ol { margin-bottom: 1.2em; padding-left: 20px; }
    li { margin-bottom: 0.4em; }

    /* Elegant Table of Contents layout */
    .toc-container {
      page-break-inside: auto;
    }
    .toc-list {
      margin-top: 1.5em;
    }
    .toc-item {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 0.6em;
      font-size: 11pt;
    }
    .toc-title {
      position: relative;
      overflow: hidden;
      flex-grow: 1;
      font-weight: 600;
      color: #1e293b;
    }
    .toc-title::after {
      content: " ....................................................................................................................................................................................................";
      position: absolute;
      padding-left: 5px;
      color: #cbd5e1;
      font-weight: 400;
    }
    .toc-page {
      padding-left: 10px;
      font-weight: 700;
      color: #1d4ed8;
      text-align: right;
      min-width: 25px;
    }
    .toc-sub-item {
      margin-left: 24px;
      font-size: 10pt;
    }
    .toc-sub-item .toc-title {
      font-weight: 400;
      color: #475569;
    }
    .toc-sub-item .toc-title::after {
      color: #e2e8f0;
    }
    .toc-sub-item .toc-page {
      font-weight: 500;
      color: #2563eb;
    }
  </style>
</head>
<body>
  ${fullBody.replace(/<img([^>]+)>/g, '<div class="image-container"><img$1></div>')}
</body>
</html>
      `;
    };

    // Construct TOC HTML function
    const generateTOC = (pageMap = null) => {
      let html = '<div class="toc-container">\n';
      html += '  <h2 id="table-of-contents">Table of Contents</h2>\n';
      html += '  <div class="toc-list">\n';
      
      for (const h of headings) {
        const pageNum = pageMap ? (pageMap[h.id] || 99) : 99;
        const isSub = h.level === 3;
        const itemClass = isSub ? 'toc-item toc-sub-item' : 'toc-item';
        
        html += `    <div class="${itemClass}">\n`;
        html += `      <span class="toc-title">${h.text}</span>\n`;
        html += `      <span class="toc-page">${pageNum}</span>\n`;
        html += `    </div>\n`;
      }
      
      html += '  </div>\n';
      html += '</div>\n';
      html += '<div class="page-break"></div>\n';
      return html;
    };

    // --- Pass 1: Render with Dummy Page Numbers ---
    console.log('Pass 1: Rendering PDF with dummy page numbers...');
    const initialTOC = generateTOC();
    const initialHTML = buildHTML(initialTOC);

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(initialHTML, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Print temporary PDF
    await page.pdf({
      path: tempPdfPath,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `<div style="height: 0; padding: 0; margin: 0;"></div>`,
      footerTemplate: `
        <div style="font-size: 7.5pt; font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: space-between; width: 100%; padding: 0 2.54cm; color: #64748b; border-top: 0.5px solid #e2e8f0; padding-top: 5px; box-sizing: border-box;">
          <span>Computer Science Department</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `
    });

    console.log('Temporary PDF generated. Parsing to resolve layout page numbers...');

    // --- Pass 2: Parse PDF and Match Headings ---
    const pdfBuffer = fs.readFileSync(tempPdfPath);
    const pagesText = [];
    const parserInstance = new PDFParse({ data: pdfBuffer });
    const textResult = await parserInstance.getText();
    
    // Sort pages in order
    textResult.pages.sort((a, b) => a.num - b.num);

    textResult.pages.forEach(p => {
      pagesText.push({
        num: p.num,
        text: p.text.toLowerCase().replace(/\s+/g, ' ').trim()
      });
    });

    console.log(`Successfully parsed ${pagesText.length} pages.`);

    // Build the page map sequentially
    const pageMap = {};
    let searchStartPage = 2; // Start after cover page (Acknowledgment is on page 2)

    pageMap['acknowledgment'] = 2;
    pageMap['table-of-contents'] = 3;
    pageMap['table-of-figures'] = 4;
    pageMap['table-of-tables'] = 5;

    // Search sequentially starting from page 6
    searchStartPage = 6;

    for (const h of headings) {
      if (['acknowledgment', 'table-of-contents', 'table-of-figures', 'table-of-tables'].includes(h.id)) {
        continue;
      }

      const normHeading = h.text.toLowerCase().replace(/\s+/g, ' ').trim();
      let foundPage = -1;

      for (let i = searchStartPage - 1; i < pagesText.length; i++) {
        const p = pagesText[i];
        
        // Skip pages that are part of the preliminary index (TOC/Figures/Tables listings)
        if (p.num <= 10) {
          if (h.id !== 'table-of-contents' && p.text.includes('table of contents')) continue;
          if (h.id !== 'table-of-figures' && h.id !== 'table-of-contents' && p.text.includes('table of figures')) continue;
          if (h.id !== 'table-of-tables' && h.id !== 'table-of-figures' && h.id !== 'table-of-contents' && p.text.includes('table of tables')) continue;
        }

        if (p.text.includes(normHeading)) {
          foundPage = p.num;
          break;
        }
      }

      if (foundPage !== -1) {
        pageMap[h.id] = foundPage;
        searchStartPage = foundPage; // Sequential search constraint
        console.log(`Matched: "${h.text}" -> Page ${foundPage}`);
      } else {
        console.warn(`WARNING: Could not resolve page for "${h.text}". Using fallback: Page ${searchStartPage}`);
        pageMap[h.id] = searchStartPage;
      }
    }

    // --- Pass 3: Re-render and Print Final PDF ---
    console.log('Pass 3: Re-rendering with resolved Table of Contents page numbers...');
    const finalTOC = generateTOC(pageMap);
    const finalHTML = buildHTML(finalTOC);

    await page.setContent(finalHTML, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Print final PDF
    await page.pdf({
      path: finalPdfPath,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `<div style="height: 0; padding: 0; margin: 0;"></div>`,
      footerTemplate: `
        <div style="font-size: 7.5pt; font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: space-between; width: 100%; padding: 0 2.54cm; color: #64748b; border-top: 0.5px solid #e2e8f0; padding-top: 5px; box-sizing: border-box;">
          <span>Computer Science Department</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `
    });

    // Capture cover page preview for visual inspection
    try {
      await page.setViewportSize({ width: 794, height: 1123 });
      const previewPath = path.join(pdfDir, 'cover_preview.png');
      await page.screenshot({ path: previewPath, fullPage: false });
      const artifactPath = path.join('C:\\Users\\Dell\\.gemini\\antigravity-ide\\brain\\ed34508d-fe90-4df0-857a-0a5bd00c55fb', 'cover_preview.png');
      fs.copyFileSync(previewPath, artifactPath);
      console.log('Cover preview screenshot updated.');
    } catch (e) {
      console.error('Error capturing cover page screenshot:', e);
    }

    // Clean up temporary files
    if (fs.existsSync(tempPdfPath)) {
      fs.unlinkSync(tempPdfPath);
    }

    await browser.close();
    console.log(`Successfully generated dynamically numbered PDF at: ${finalPdfPath}`);

  } catch (error) {
    console.error('Error rebuilding PDF:', error);
    process.exit(1);
  }
})();
