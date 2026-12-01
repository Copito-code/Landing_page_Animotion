import express from 'express';
import cors from 'cors';
import pg from 'pg';

const { Pool } = pg;
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS poll_options (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      tag TEXT NOT NULL,
      votes INTEGER DEFAULT 0
    )
  `);

  const options = [
    ['opt1', 'Sí. Es una herramienta brutal y muy necesaria', '[01]', 0],
    ['opt2', 'Puede ser. Tiene potencial, pero hay que ver para creer', '[02]', 0],
    ['opt3', 'No lo sé, tengo dudas', '[03]', 0],
  ];

  for (const opt of options) {
    await pool.query(
      `INSERT INTO poll_options (id, label, tag, votes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      opt
    );
  }
}

initDb().catch((err) => console.error('Error inicializando Supabase:', err));

app.get('/', (req, res) => {
  res.json({ status: 'AniMotion backend online', endpoint: '/api/poll' });
});

app.get('/api/poll', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM poll_options ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    console.error('Error al obtener encuesta:', err);
    res.status(500).json({ error: 'Error al consultar la base de datos' });
  }
});

app.post('/api/poll/vote', async (req, res) => {
  const { optionId } = req.body;
  try {
    await pool.query('UPDATE poll_options SET votes = votes + 1 WHERE id = $1', [optionId]);
    const { rows } = await pool.query('SELECT * FROM poll_options ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    console.error('Error al registrar voto:', err);
    res.status(500).json({ error: 'Error al registrar el voto' });
  }
});

app.listen(PORT, () => {
  console.log(`⚡ PostgreSQL (Supabase) listo en http://localhost:${PORT}/api/poll`);
});