require('dotenv').config();
const express = require('express');
const ExcelJS = require('exceljs');
const marked = require('marked');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const workbook = new ExcelJS.Workbook();
const excelPath = './blog_data.xlsx'; // Path to your Excel file

async function findBlogContent(userQuestion) {
    await workbook.xlsx.readFile(excelPath);
    const worksheet = workbook.getWorksheet(1);

    const matches = [];

    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return; // Skip header

        const topic = row.getCell(2).value;
        const content = row.getCell(3).value;

        if (topic.toLowerCase().includes(userQuestion.toLowerCase())) {
            matches.push({
                questionNumber: row.getCell(1).value,
                topic,
                content
            });
        }
    });

    return matches.length > 0 ? matches : null;
}

app.post('/ask', async (req, res) => {
    try {
        const userInput = req.body.question;

        // First try to find in Excel
        const excelResults = await findBlogContent(userInput);
        if (excelResults) {
            return res.json({ response: excelResults.map(r => r.content).join('\n\n') });
        }

        // Fallback to OpenRouter API
        const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: "deepseek/deepseek-r1-zero:free",
                messages: [{ role: 'user', content: userInput }]
            })
        });

        const data = await openRouterResponse.json();
        res.json({ response: data.choices?.[0]?.message?.content || 'No response' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/process-questions', async (req, res) => {
    try {
      const workbook = new ExcelJS.Workbook();
      
      // 1. Read file with validation
      try {
        await workbook.xlsx.readFile(excelPath);
      } catch (readError) {
        throw new Error(`Failed to read Excel file: ${readError.message}`);
      }
  
      const worksheet = workbook.getWorksheet(1);
      let processedCount = 0;
  
      // 2. Use manual row iteration
      const rowCount = worksheet.rowCount;
      for (let rowNumber = 2; rowNumber <= rowCount; rowNumber++) {
        const row = worksheet.getRow(rowNumber);
        
        try {
          const question = row.getCell(2).value;
          if (!question) continue;
  
          // 3. Add artificial delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 1000));
  
          // 4. Process question
          const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            // ... keep headers and body ...
          });
  
          // 5. Validate API response
          if (!apiResponse.ok) {
            throw new Error(`API Error: ${apiResponse.status}`);
          }
  
          const responseData = await apiResponse.json();
          const markdownContent = responseData.choices?.[0]?.message?.content || '';
          
          // 6. Simplify markdown conversion
          const cleanText = marked.parse(markdownContent)
            .replace(/<\/?[^>]+(>|$)/g, "") // Better HTML tag removal
            .replace(/\n{3,}/g, "\n\n")     // Compact empty lines
            .trim();
  
          // 7. Validate content length
          if (cleanText.length < 10) {
            throw new Error('Insufficient response length');
          }
  
          // 8. Update cell
          row.getCell(3).value = cleanText;
          processedCount++;
          
          // 9. Periodic saves
          if (processedCount % 5 === 0) {
            await workbook.xlsx.writeFile(excelPath);
          }
  
        } catch (rowError) {
          console.error(`Row ${rowNumber} error:`, rowError);
          row.getCell(3).value = `ERROR: ${rowError.message}`;
        }
      }
  
      // 10. Final save
      await workbook.xlsx.writeFile(excelPath);
      
      res.json({
        success: true,
        processed: processedCount,
        message: `Saved ${processedCount} responses to ${excelPath}`
      });
  
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        stack: error.stack // Temporary for debugging
      });
    }
  });

// Add this as the LAST middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Server error!' });
});
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/excel-check', async (req, res) => {
    try {
        const stats = await fs.promises.stat(excelPath);
        res.json({
            exists: true,
            path: excelPath,
            size: stats.size,
            modified: stats.mtime
        });
    } catch (e) {
        res.json({ exists: false, error: e.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));