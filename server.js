import { fastify } from 'fastify'
import cors from '@fastify/cors'
import pool from './db.js'
import 'dotenv/config'

const server = fastify({ logger: true })

await server.register(cors, {
  origin: '*',
})

/* GET PROJECTS */
server.get('/projects', async () => {
  const result = await pool.query(`
    SELECT 
      p.id,
      p.name,
      p.budget,
      p.cost,
      c.id as category_id,
      c.name as category_name
    FROM projects p
    JOIN categories c ON p.category_id = c.id
  `)

  return result.rows.map(p => ({
    id: Number(p.id),
    name: p.name,
    budget: Number(p.budget),
    cost: Number(p.cost),
    category: {
      id: Number(p.category_id),
      name: p.category_name
    }
  }))
})

/* GET PROJECT BY ID */
server.get('/projects/:id', async (request, reply) => {
  const { id } = request.params

  const project = await pool.query(`
    SELECT 
      p.id,
      p.name,
      p.budget,
      p.cost,
      c.id as category_id,
      c.name as category_name
    FROM projects p
    JOIN categories c ON p.category_id = c.id
    WHERE p.id = $1
  `, [id])

  if (project.rowCount === 0) {
    return reply.status(404).send({ error: 'Projeto não encontrado' })
  }

  const services = await pool.query(
    'SELECT * FROM services WHERE project_id = $1',
    [id]
  )

  const p = project.rows[0]

  return {
    id: Number(p.id),
    name: p.name,
    budget: Number(p.budget),
    cost: Number(p.cost),
    category: {
      id: Number(p.category_id),
      name: p.category_name
    },
    services: services.rows.map(s => ({
      id: Number(s.id),
      name: s.name,
      cost: Number(s.cost),
      description: s.description,
      project_id: Number(s.project_id)
    }))
  }
})

/* CREATE PROJECT */
server.post('/projects', async (request, reply) => {
  const { name, budget, category } = request.body

  const result = await pool.query(
    `INSERT INTO projects (name, budget, cost, category_id)
     VALUES ($1, $2, 0, $3) RETURNING *`,
    [name, Number(budget), Number(category.id)]
  )

  const p = result.rows[0]

  return reply.status(201).send({
    id: Number(p.id),
    name: p.name,
    budget: Number(p.budget),
    cost: Number(p.cost),
    category
  })
})

/* UPDATE PROJECT */
server.put('/projects/:id', async (request, reply) => {
  const { id } = request.params
  const { name, budget, cost, category } = request.body

  const result = await pool.query(
    `
    UPDATE projects
    SET name = $1, budget = $2, cost = $3, category_id = $4
    WHERE id = $5
    RETURNING *
    `,
    [name, Number(budget), Number(cost), Number(category.id), id]
  )

  if (result.rowCount === 0) {
    return reply.status(404).send({ error: 'Projeto não encontrado' })
  }

  const p = result.rows[0]

  return {
    id: Number(p.id),
    name: p.name,
    budget: Number(p.budget),
    cost: Number(p.cost),
    category
  }
})

/* DELETE PROJECT */
server.delete('/projects/:id', async (request, reply) => {
  const { id } = request.params

  const result = await pool.query(
    'DELETE FROM projects WHERE id = $1 RETURNING *',
    [id]
  )

  if (result.rowCount === 0) {
    return reply.status(404).send({ error: 'Projeto não encontrado' })
  }

  return reply.status(204).send()
})

/* CREATE SERVICE */
server.post('/services', async (request, reply) => {
  const { name, cost, description, project_id } = request.body

  const result = await pool.query(
    `INSERT INTO services (name, cost, description, project_id)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, Number(cost), description, Number(project_id)]
  )

  // atualiza custo do projeto
  await pool.query(
    `UPDATE projects SET cost = cost + $1 WHERE id = $2`,
    [Number(cost), Number(project_id)]
  )

  return result.rows[0]
})

/* DELETE SERVICE */
server.delete('/services/:id', async (request, reply) => {
  const { id } = request.params

  const service = await pool.query(
    'SELECT * FROM services WHERE id = $1',
    [id]
  )

  if (service.rowCount === 0) {
    return reply.status(404).send({ error: 'Serviço não encontrado' })
  }

  const s = service.rows[0]

  await pool.query('DELETE FROM services WHERE id = $1', [id])

  // atualiza custo
  await pool.query(
    `UPDATE projects SET cost = cost - $1 WHERE id = $2`,
    [Number(s.cost), Number(s.project_id)]
  )

  return reply.status(204).send()
})

/* GET CATEGORIES */
server.get('/categories', async () => {
  const result = await pool.query('SELECT * FROM categories')

  return result.rows.map(c => ({
    id: Number(c.id),
    name: c.name
  }))
})

/* START SERVER */
const start = async () => {
  try {
    await server.listen({ port: 10000, host: '0.0.0.0' })
    console.log('🚀 API rodando')
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}

start()