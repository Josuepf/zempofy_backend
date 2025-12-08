const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose'); // <-- Mongoose importado

const app = express();
const PORT = process.env.PORT || 3000;

// O Cyclic vai injetar a URL do DB aqui. 
// Usamos a variável de ambiente padronizada:
const MONGODB_URI = process.env.MONGODB_URI;

// --- Configuração do Mongoose e Schema ---
// 1. Defina o Schema (estrutura dos seus dados)
// Usamos um _id fixo ('dadosGlobais') para garantir que só teremos UM documento com todos os dados.
const DadosSchema = new mongoose.Schema({
    _id: { type: String, default: 'dadosGlobais' }, 
    pessoas: Array,
    tarefasFeitas: Array,
    locais: Array
}, { _id: false }); // Impedir que o Mongoose crie um _id aleatório

// 2. Crie o Modelo para interagir com a coleção 'dados'
const DadosModel = mongoose.model('Dados', DadosSchema, 'dados'); 

// Conexão com o DB (O Cyclic fará esta conexão)
if (MONGODB_URI) {
    mongoose.connect(MONGODB_URI)
        .then(() => console.log('Conectado ao MongoDB!'))
        .catch(err => console.error('Erro de conexão ao DB:', err));
} else {
    // Apenas para rodar localmente sem DB, se necessário.
    console.warn("MONGODB_URI não definida. O deploy no Cyclic vai definir isso."); 
}
// ------------------------------------------

app.use(cors());
app.use(express.json());

// Função para ler dados do DB
async function lerDados() {
    // Busca o documento único
    let dados = await DadosModel.findOne({ _id: 'dadosGlobais' });

    if (!dados) {
        // Se não existir (primeira vez), cria o documento inicial vazio
        dados = await DadosModel.create({ 
            _id: 'dadosGlobais', 
            pessoas: [], 
            tarefasFeitas: [], 
            locais: [] 
        });
    }
    return dados.toObject(); // Retorna o objeto puro
}

// GET – retorna todos os dados
app.get('/api/tarefas', async (req, res) => {
    try {
        const dados = await lerDados();
        res.json(dados);
    } catch (error) {
        console.error('Erro ao buscar dados:', error);
        res.status(500).json({ erro: 'Falha ao ler dados do banco de dados' });
    }
});

// POST – salva dados
app.post('/api/tarefas', async (req, res) => {
    const novo = req.body;

    if (!novo.pessoas || !Array.isArray(novo.pessoas)) {
        return res.status(400).json({ erro: 'Formato inválido: precisa de pessoas' });
    }

    // Atualiza o documento único com os novos dados
    try {
        await DadosModel.updateOne(
            { _id: 'dadosGlobais' }, // Filtro para encontrar o documento
            { 
                $set: { 
                    pessoas: novo.pessoas, 
                    tarefasFeitas: novo.tarefasFeitas || [], 
                    locais: novo.locais || [] 
                } 
            },
            { upsert: true } // Cria se não existir (garante que ele sempre existe)
        );
        res.status(200).json({ mensagem: 'Dados salvos com sucesso' });
    } catch (error) {
        console.error('Erro ao salvar dados:', error);
        res.status(500).json({ erro: 'Falha ao salvar dados no banco de dados' });
    }
});

app.get('/', (req, res) => {
    res.send('Zempofy backend funcionando 🚀');
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});