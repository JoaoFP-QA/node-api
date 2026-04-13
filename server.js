import { fastify } from 'fastify'
import pool from './db.js'
import 'dotenv/config'
import cors from '@fastify/cors'


const server = fastify({ logger: true })

await server.register(cors, {
  origin: '*', 
})

server.get('/', () => {
    return { status: 'ok', mensagem: 'API rodando' }
})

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
        id: p.id,
        name: p.name,
        budget: p.budget,
        cost: p.cost,
        category: {
            id: p.category_id,
            name: p.category_name
        }
    }))
})


server.get('/categories', async () => {
    const result = await pool.query('SELECT * FROM categories')
    return result.rows
})

server.get('/projects/:id', async (request, reply) => {
    const { id } = request.params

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
        WHERE p.id = $1
    `, [id])

    if (result.rowCount === 0) {
        return reply.status(404).send({ error: 'Projeto não encontrado' })
    }

    const p = result.rows[0]

    return {
        id: p.id,
        name: p.name,
        budget: p.budget,
        cost: p.cost,
        category: {
            id: p.category_id,
            name: p.category_name
        }
    }
})


server.post('/projects', async (request, reply) => {
    const { name, budget, category } = request.body

    // valida categoria no banco
    const categoryExists = await pool.query(
        'SELECT * FROM categories WHERE id = $1',
        [category.id]
    )

    if (categoryExists.rowCount === 0) {
        return reply.status(400).send({ error: 'Categoria inválida' })
    }
     const cost = 0

    const result = await pool.query(
        'INSERT INTO projects (name, budget, cost, category_id) VALUES ($1, $2, $3, $4) RETURNING *',
        [name, budget, cost, category.id]
    )

    const project = result.rows[0]

    return reply.status(201).send({
        id: project.id,
        name: project.name,
        budget: project.budget,
        cost: project.cost,
        category: {
            id: category.id,
            name: category.name
        }
    })
})

// DELETE projeto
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

const start = async () => {
  try {
    const port = process.env.PORT || 10000

    await server.listen({
      host: '0.0.0.0',
      port: port
    })

    console.log(`🚀 Servidor rodando na porta ${port}`)
  } catch (err) {
    console.error('Erro ao iniciar servidor:', err)
    process.exit(1)
  }
}

start()