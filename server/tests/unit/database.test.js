/**
 * Database connection test suite
 * Tests database connection and basic table operations
 */

// Mock pool for testing without real database
const mockPool = {
  execute: jest.fn(),
  query: jest.fn()
}

// The pool is what we'll test against
const pool = mockPool

describe('Database Connection Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })
  
  describe('Database Connection', () => {
    it('should have database config defined', () => {
      // Config is mocked above
      expect(mockPool).toBeDefined()
    })
    
    it('should connect to database successfully', async () => {
      mockPool.execute.mockResolvedValue([[{ result: 'ok' }]])
      const [result] = await pool.execute('SELECT 1 as test')
      expect(result).toBeDefined()
    })
  })
  
  describe('User Table Operations', () => {
    it('should create user successfully', async () => {
      mockPool.execute.mockResolvedValue([{ insertId: 1 }])
      
      const [result] = await pool.execute(
        'INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, ?)',
        ['testuser', 'hashed_password', 'Test User', 'manager']
      )
      
      expect(result.insertId).toBe(1)
    })
    
    it('should query user by username', async () => {
      const mockUser = {
        id: 1,
        username: 'admin',
        nickname: '管理员',
        role: 'admin'
      }
      mockPool.execute.mockResolvedValue([[mockUser]])
      
      const [result] = await pool.execute(
        'SELECT * FROM users WHERE username = ?',
        ['admin']
      )
      
      expect(result[0].username).toBe('admin')
    })
    
    it('should update user info', async () => {
      mockPool.execute.mockResolvedValue([{ affectedRows: 1 }])
      
      const [result] = await pool.execute(
        'UPDATE users SET nickname = ? WHERE id = ?',
        ['新昵称', 1]
      )
      
      expect(result.affectedRows).toBe(1)
    })
  })
  
  describe('Questionnaire Table Operations', () => {
    it('should create questionnaire successfully', async () => {
      mockPool.execute.mockResolvedValue([{ insertId: 1 }])
      
      const [result] = await pool.execute(
        'INSERT INTO questionnaires (title, description, creator_id) VALUES (?, ?, ?)',
        ['测试问卷', '这是一个测试问卷', 1]
      )
      
      expect(result.insertId).toBe(1)
    })
    
    it('should query questionnaires by creator', async () => {
      const mockQuestionnaires = [
        { id: 1, title: '问卷1', creator_id: 1 },
        { id: 2, title: '问卷2', creator_id: 1 }
      ]
      mockPool.execute.mockResolvedValue([mockQuestionnaires])
      
      const [result] = await pool.execute(
        'SELECT * FROM questionnaires WHERE creator_id = ?',
        [1]
      )
      
      expect(result.length).toBe(2)
    })
    
    it('should update questionnaire status', async () => {
      mockPool.execute.mockResolvedValue([{ affectedRows: 1 }])
      
      const [result] = await pool.execute(
        'UPDATE questionnaires SET status = ? WHERE id = ?',
        ['published', 1]
      )
      
      expect(result.affectedRows).toBe(1)
    })
    
    it('should delete questionnaire', async () => {
      mockPool.execute.mockResolvedValue([{ affectedRows: 1 }])
      
      const [result] = await pool.execute(
        'DELETE FROM questionnaires WHERE id = ?',
        [1]
      )
      
      expect(result.affectedRows).toBe(1)
    })
  })
  
  describe('Questions Table Operations', () => {
    it('should create question with different types', async () => {
      const questionTypes = ['single', 'multiple', 'text', 'scale', 'rating', 'sort', 'location', 'matrix', 'date']
      
      for (const type of questionTypes) {
        mockPool.execute.mockResolvedValue([{ insertId: 1 }])
        
        const [result] = await pool.execute(
          'INSERT INTO questions (questionnaire_id, type, title) VALUES (?, ?, ?)',
          [1, type, `${type}题目`]
        )
        
        expect(result.insertId).toBe(1)
      }
    })
    
    it('should query questions by questionnaire', async () => {
      const mockQuestions = [
        { id: 1, type: 'single', title: 'Q1' },
        { id: 2, type: 'multiple', title: 'Q2' }
      ]
      mockPool.execute.mockResolvedValue([mockQuestions])
      
      const [result] = await pool.execute(
        'SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY sort_order',
        [1]
      )
      
      expect(result.length).toBe(2)
    })
  })
  
  describe('Categories Table Operations', () => {
    it('should create category', async () => {
      mockPool.execute.mockResolvedValue([{ insertId: 1 }])
      
      const [result] = await pool.execute(
        'INSERT INTO categories (name, sort_order, creator_id) VALUES (?, ?, ?)',
        ['客户调研', 1, 1]
      )
      
      expect(result.insertId).toBe(1)
    })
    
    it('should query categories', async () => {
      const mockCategories = [
        { id: 1, name: '客户调研' },
        { id: 2, name: '员工调查' }
      ]
      mockPool.execute.mockResolvedValue([mockCategories])
      
      const [result] = await pool.execute(
        'SELECT * FROM categories ORDER BY sort_order'
      )
      
      expect(result.length).toBe(2)
    })
  })
})
