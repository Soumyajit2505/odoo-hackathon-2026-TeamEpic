const { Parser } = require("json2csv");

const buildCsv = (rows, fields) => {
  const parser = new Parser({ fields });
  return parser.parse(rows);
};

module.exports = { buildCsv };
