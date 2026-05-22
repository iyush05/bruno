const express = require("express");

const app = express();

app.get("/saml", (req, res) => {
  res.setHeader("Content-Type", "text/html");

  res.send(`
    <!DOCTYPE html>
    <html>
      <body>
        <form>
          <input type="hidden" name="SAMLResponse" value="TOKEN_123" />
        </form>
      </body>
    </html>
  `);
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
