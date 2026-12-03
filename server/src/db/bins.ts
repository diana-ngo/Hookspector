import pool from './postgres.ts';

export type Bin = {
  id: string;
  name: string;
  created_at: Date;
};

export async function createBin(name: string): Promise<Bin> {
  const result = await pool.query<Bin>(
    `INSERT INTO bins (name)
    VALUES (TRIM($1))
    RETURNING id, name, created_at;`, [name]
  );

  const bin = result.rows[0];

  if (!bin) throw new Error('Insert into bins returned no row');
  return bin;
}

export async function getBins(): Promise<Bin[]> {
  const result = await pool.query<Bin>(
    `SELECT 
      id, 
      name, 
      created_at 
    FROM bins
    ORDER BY created_at DESC`
  );

  return result.rows;
}

export async function getBinById(id: string): Promise<Bin | null> {
  const result = await pool.query<Bin>(
    `SELECT 
      id, 
      name, 
      created_at 
    FROM bins
    WHERE id = $1`, [id]
  );

  return result.rows[0] ?? null;
}
