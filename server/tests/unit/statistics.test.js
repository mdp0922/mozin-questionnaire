/**
 * Statistics calculation test suite
 * Tests statistics calculation and cross-analysis
 */

describe('Statistics Calculation Tests', () => {
  // Mock response data
  const mockResponses = [
    {
      id: 1,
      answers: [
        { question_id: 1, value: '男' },
        { question_id: 2, value: '25' },
        { question_id: 3, value: ['满意', '非常满意'] }
      ]
    },
    {
      id: 2,
      answers: [
        { question_id: 1, value: '女' },
        { question_id: 2, value: '30' },
        { question_id: 3, value: ['满意'] }
      ]
    },
    {
      id: 3,
      answers: [
        { question_id: 1, value: '男' },
        { question_id: 2, value: '28' },
        { question_id: 3, value: ['一般', '满意'] }
      ]
    }
  ]
  
  describe('Basic Statistics Calculation', () => {
    it('should calculate response count', () => {
      const calculateResponseCount = (responses) => responses.length
      expect(calculateResponseCount(mockResponses)).toBe(3)
    })
    
    it('should calculate completion rate', () => {
      const calculateCompletionRate = (responses) => {
        const completed = responses.filter(r => r.status === 'completed').length
        return (completed / responses.length) * 100
      }
      
      const responsesWithStatus = mockResponses.map(r => ({ ...r, status: 'completed' }))
      expect(calculateCompletionRate(responsesWithStatus)).toBe(100)
    })
    
    it('should calculate average time', () => {
      const responsesWithDuration = [
        { id: 1, duration: 120 },
        { id: 2, duration: 180 },
        { id: 3, duration: 150 }
      ]
      
      const calculateAverageTime = (responses) => {
        const total = responses.reduce((sum, r) => sum + (r.duration || 0), 0)
        return total / responses.length
      }
      
      expect(calculateAverageTime(responsesWithDuration)).toBe(150)
    })
  })
  
  describe('Single Choice Statistics', () => {
    it('should calculate option distribution', () => {
      const questionAnswers = [
        { value: '男' },
        { value: '女' },
        { value: '男' }
      ]
      
      const calculateDistribution = (answers) => {
        const counts = {}
        answers.forEach(a => {
          counts[a.value] = (counts[a.value] || 0) + 1
        })
        return Object.entries(counts).map(([option, count]) => ({
          option,
          count,
          percentage: (count / answers.length * 100).toFixed(2)
        }))
      }
      
      const result = calculateDistribution(questionAnswers)
      expect(result).toContainEqual({ option: '男', count: 2, percentage: '66.67' })
      expect(result).toContainEqual({ option: '女', count: 1, percentage: '33.33' })
    })
  })
  
  describe('Multiple Choice Statistics', () => {
    it('should calculate multiple selection distribution', () => {
      const questionAnswers = [
        { value: ['满意', '非常满意'] },
        { value: ['满意'] },
        { value: ['一般', '满意'] }
      ]
      
      const calculateMultipleDistribution = (answers) => {
        const counts = {}
        let totalSelections = 0
        
        answers.forEach(a => {
          if (Array.isArray(a.value)) {
            a.value.forEach(v => {
              counts[v] = (counts[v] || 0) + 1
              totalSelections++
            })
          }
        })
        
        return Object.entries(counts).map(([option, count]) => ({
          option,
          count,
          percentage: (count / answers.length * 100).toFixed(2)
        }))
      }
      
      const result = calculateMultipleDistribution(questionAnswers)
      expect(result).toContainEqual({ option: '满意', count: 3, percentage: '100.00' })
    })
  })
  
  describe('Scale Statistics', () => {
    it('should calculate scale average', () => {
      const questionAnswers = [
        { value: 4 },
        { value: 5 },
        { value: 3 },
        { value: 5 }
      ]
      
      const calculateScaleAverage = (answers) => {
        const values = answers.map(a => a.value).filter(v => v != null)
        const sum = values.reduce((a, b) => a + b, 0)
        return (sum / values.length).toFixed(2)
      }
      
      expect(calculateScaleAverage(questionAnswers)).toBe('4.25')
    })
    
    it('should calculate scale distribution', () => {
      const questionAnswers = [
        { value: 1 },
        { value: 2 },
        { value: 3 },
        { value: 4 },
        { value: 5 }
      ]
      
      const calculateScaleDistribution = (answers) => {
        const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        answers.forEach(a => {
          if (counts[a.value] !== undefined) {
            counts[a.value]++
          }
        })
        return counts
      }
      
      const result = calculateScaleDistribution(questionAnswers)
      expect(result).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 })
    })
  })
  
  describe('Sort Question Statistics', () => {
    it('should calculate sort position average', () => {
      const questionAnswers = [
        { value: [{ text: 'A', order: 1 }, { text: 'B', order: 2 }, { text: 'C', order: 3 }] },
        { value: [{ text: 'B', order: 1 }, { text: 'A', order: 2 }, { text: 'C', order: 3 }] },
        { value: [{ text: 'C', order: 1 }, { text: 'A', order: 2 }, { text: 'B', order: 3 }] }
      ]
      
      const calculateSortAverage = (answers) => {
        const options = ['A', 'B', 'C']
        const result = {}
        
        options.forEach(opt => {
          const orders = answers
            .filter(a => a.value)
            .map(a => a.value.find(v => v.text === opt)?.order || 0)
            .filter(o => o > 0)
          
          if (orders.length > 0) {
            result[opt] = (orders.reduce((a, b) => a + b, 0) / orders.length).toFixed(2)
          }
        })
        
        return result
      }
      
      const result = calculateSortAverage(questionAnswers)
      // A: orders 1, 2, 2 = 5/3 = 1.67
      // B: orders 2, 1, 3 = 6/3 = 2.00
      // C: orders 3, 3, 1 = 7/3 = 2.33
      expect(result.A).toBe('1.67')
      expect(result.B).toBe('2.00')
      expect(result.C).toBe('2.33')
    })
  })
  
  describe('Cross Analysis', () => {
    it('should analyze correlation between two questions', () => {
      const answers = [
        { question_id: 1, value: '男' },
        { question_id: 2, value: '25' },
        { question_id: 1, value: '女' },
        { question_id: 2, value: '30' }
      ]
      
      const crossAnalyze = (answers, q1Id, q2Id) => {
        const q1Answers = answers.filter(a => a.question_id === q1Id)
        const q2Answers = answers.filter(a => a.question_id === q2Id)
        
        // Simple cross analysis
        const result = {}
        q1Answers.forEach((a1, i) => {
          const a2 = q2Answers[i]
          if (a1.value && a2?.value) {
            if (!result[a1.value]) {
              result[a1.value] = []
            }
            result[a1.value].push(a2.value)
          }
        })
        
        return result
      }
      
      const result = crossAnalyze(answers, 1, 2)
      expect(result['男']).toContain('25')
      expect(result['女']).toContain('30')
    })
    
    it('should calculate average by group', () => {
      const responses = [
        { answers: [{ question_id: 1, value: '男' }, { question_id: 2, value: 25 }] },
        { answers: [{ question_id: 1, value: '女' }, { question_id: 2, value: 30 }] },
        { answers: [{ question_id: 1, value: '男' }, { question_id: 2, value: 35 }] }
      ]
      
      const calculateAverageByGroup = (responses, groupQId, valueQId) => {
        const groups = {}
        
        responses.forEach(r => {
          const group = r.answers.find(a => a.question_id === groupQId)?.value
          const value = r.answers.find(a => a.question_id === valueQId)?.value
          
          if (group && value) {
            if (!groups[group]) {
              groups[group] = []
            }
            groups[group].push(parseInt(value))
          }
        })
        
        const result = {}
        Object.entries(groups).forEach(([key, values]) => {
          result[key] = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)
        })
        
        return result
      }
      
      const result = calculateAverageByGroup(responses, 1, 2)
      expect(result['男']).toBe('30.00')
      expect(result['女']).toBe('30.00')
    })
  })
  
  describe('Location Statistics', () => {
    it('should calculate location distribution', () => {
      const locationAnswers = [
        { value: { latitude: 39.9, longitude: 116.4 } },
        { value: { latitude: 31.2, longitude: 121.5 } },
        { value: { latitude: 23.1, longitude: 113.2 } }
      ]
      
      const calculateLocationStats = (answers) => {
        const lats = answers.map(a => a.value?.latitude).filter(l => l != null)
        const lngs = answers.map(a => a.value?.longitude).filter(l => l != null)
        
        return {
          count: answers.length,
          avg_latitude: (lats.reduce((a, b) => a + b, 0) / lats.length).toFixed(4),
          avg_longitude: (lngs.reduce((a, b) => a + b, 0) / lngs.length).toFixed(4)
        }
      }
      
      const result = calculateLocationStats(locationAnswers)
      expect(result.count).toBe(3)
      expect(result.avg_latitude).toBe('31.4000')
    })
  })
})
