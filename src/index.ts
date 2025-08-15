import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';

// Interface pour représenter un utilisateur dans la base de données
interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

// Interface pour les données de réponse standardisées
interface ResponseData {
  status: string;
  message: string;
  data?: unknown;
  timestamp: string;
  environment: string;
}

// Configuration de la connexion à la base de données PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Fonction d'initialisation de la base de données
const initializeDatabase = async (): Promise<void> => {
  try {
    const initSql = readFileSync(join(__dirname, 'init.sql'), 'utf8');
    await pool.query(initSql);
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

// Variable pour éviter les initialisations multiples
let isInitialized = false;

// Fonction utilitaire pour créer une réponse HTTP standardisée
const createResponse = (statusCode: number, data: ResponseData): APIGatewayProxyResult => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
    body: JSON.stringify(data, null, 2),
  };
};

// Fonction pour récupérer tous les utilisateurs (READ)
const getUsers = async (): Promise<APIGatewayProxyResult> => {
  try {
    const result = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
    
    return createResponse(200, {
      status: 'success',
      message: 'Users retrieved successfully',
      data: result.rows,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Failed to retrieve users',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};

// Fonction pour récupérer un utilisateur spécifique par ID
const getUserById = async (id: string): Promise<APIGatewayProxyResult> => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return createResponse(404, {
        status: 'error',
        message: 'User not found',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    return createResponse(200, {
      status: 'success',
      message: 'User retrieved successfully',
      data: result.rows[0],
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Failed to retrieve user',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};

// Fonction pour créer un nouvel utilisateur (CREATE)
const createUser = async (body: string): Promise<APIGatewayProxyResult> => {
  try {
    const { name, email } = JSON.parse(body);
    
    // Validation des données d'entrée
    if (!name || !email) {
      return createResponse(400, {
        status: 'error',
        message: 'Name and email are required',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Vérification si l'email existe déjà
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return createResponse(409, {
        status: 'error',
        message: 'Email already exists',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Insertion du nouvel utilisateur
    const result = await pool.query(
      'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *',
      [name, email]
    );
    
    return createResponse(201, {
      status: 'success',
      message: 'User created successfully',
      data: result.rows[0],
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Failed to create user',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};

// Fonction pour mettre à jour un utilisateur existant (UPDATE)
const updateUser = async (id: string, body: string): Promise<APIGatewayProxyResult> => {
  try {
    const { name, email } = JSON.parse(body);
    
    // Validation des données d'entrée
    if (!name || !email) {
      return createResponse(400, {
        status: 'error',
        message: 'Name and email are required',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Vérification si l'utilisateur existe
    const userExists = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
    if (userExists.rows.length === 0) {
      return createResponse(404, {
        status: 'error',
        message: 'User not found',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Vérification si l'email est déjà utilisé par un autre utilisateur
    const emailExists = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, id]);
    if (emailExists.rows.length > 0) {
      return createResponse(409, {
        status: 'error',
        message: 'Email already exists',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Mise à jour de l'utilisateur
    const result = await pool.query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING *',
      [name, email, id]
    );
    
    return createResponse(200, {
      status: 'success',
      message: 'User updated successfully',
      data: result.rows[0],
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Failed to update user',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};

// Fonction pour supprimer un utilisateur (DELETE)
const deleteUser = async (id: string): Promise<APIGatewayProxyResult> => {
  try {
    // Vérification si l'utilisateur existe
    const userExists = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
    if (userExists.rows.length === 0) {
      return createResponse(404, {
        status: 'error',
        message: 'User not found',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }
    
    // Suppression de l'utilisateur
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    
    return createResponse(200, {
      status: 'success',
      message: 'User deleted successfully',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Failed to delete user',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};

// Handler principal de la Lambda - point d'entrée pour toutes les requêtes
export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {

  // Initialisation de la base de données au premier appel
  if (!isInitialized) {
    await initializeDatabase();
    isInitialized = true;
  }

  // Logging pour debug - très important pour diagnostiquer les problèmes en production
  console.log('Event: ', JSON.stringify(event, null, 2));
  console.log('Context: ', JSON.stringify(context, null, 2));

  const httpMethod = event.httpMethod;
  const pathParameters = event.pathParameters;
  const body = event.body;

  try {
    // Gestion des requêtes CORS preflight
    if (httpMethod === 'OPTIONS') {
      return createResponse(200, {
        status: 'success',
        message: 'CORS preflight response',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      });
    }

    // Router les requêtes selon la méthode HTTP et les paramètres de chemin
    switch (httpMethod) {
      case 'GET':
        if (pathParameters?.id) {
          // GET /users/{id} - récupérer un utilisateur spécifique
          return await getUserById(pathParameters.id);
        } else {
          // GET /users - récupérer tous les utilisateurs
          return await getUsers();
        }

      case 'POST':
        // POST /users - créer un nouvel utilisateur
        if (!body) {
          return createResponse(400, {
            status: 'error',
            message: 'Request body is required',
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV || 'development',
          });
        }
        return await createUser(body);

      case 'PUT':
        // PUT /users/{id} - mettre à jour un utilisateur existant
        if (!pathParameters?.id || !body) {
          return createResponse(400, {
            status: 'error',
            message: 'User ID and request body are required',
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV || 'development',
          });
        }
        return await updateUser(pathParameters.id, body);

      case 'DELETE':
        // DELETE /users/{id} - supprimer un utilisateur
        if (!pathParameters?.id) {
          return createResponse(400, {
            status: 'error',
            message: 'User ID is required',
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV || 'development',
          });
        }
        return await deleteUser(pathParameters.id);

      default:
        // Méthode HTTP non supportée
        return createResponse(405, {
          status: 'error',
          message: 'Method not allowed',
          timestamp: new Date().toISOString(),
          environment: process.env.NODE_ENV || 'development',
        });
    }
  } catch (error) {
    // Gestion globale des erreurs non prévues
    console.error('Unhandled error:', error);
    return createResponse(500, {
      status: 'error',
      message: 'Internal server error',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  }
};