import { fastify } from 'fastify'
import { projects, categories } from './dataBase.js'

const server = fastify ({ logger: true })

server.get('/', () => {
    return {status: 'ok', mensagem: 'API rodando'}

})

server.get('/projects', () => {
    return projects

})
server.get('/categories', () => {
    return categories

})
server.get ('/projects/:id', (request, reply) => {
    const {id} =request.params
    const project = projects.find(p => p.id === id)

    if (!project) {
        return reply.status(404).send({ error: 'Projeto não encontrado'})
    }
    return project
})
server.post('/projects', {
    schema: {
        body: {
            type: 'object',
            required: ['name', 'budget', 'category'],
            properties: {
                name: { type: 'string', minLength: 3 },
                budget: { type: 'number', minimum: 1 },
                category: {
                    type: 'object',
                    required: ['id', 'name'],
                    properties: {
                        id: { type: 'string' },
                        name: { type: 'string' }
                    }
                }
            }
        }
    }
}, (request, reply) => {

    const newProject = {
        ...request.body,
        id: String(Date.now()),
        cost: 0,
        services: []
    }

   
    const categoryExists = categories.find(c => c.id === newProject.category.id)

    if (!categoryExists) {
        return reply.status(400).send({ error: 'Categoria inválida' })
    }

    projects.push(newProject)

    return reply.status(201).send(newProject)
})


server.delete('/projects/:id', (request, reply) => {
    const { id } = request.params

    const index = projects.findIndex(p => p.id === id)

    if (index === -1) {
        return reply.status(404).send({ error: 'Projeto não encontrado' })
    }

    projects.splice(index, 1)

    return reply.status(204).send()
})


server.listen({ port: 3333 }, () => {
    console.log('🚀 Servidor rodando em http://localhost:3333')
})