import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../utils/api'

export interface Question {
  id?: number
  questionnaire_id?: number
  type: string
  title: string
  description?: string
  options: any[]
  validation?: any
  required: boolean
  sort_order: number
  logic?: any
  matrix_config?: any
}

export interface Questionnaire {
  id?: number
  title: string
  description?: string
  cover_image?: string
  category_id?: number
  settings?: any
  status?: string
  response_count?: number
  start_time?: string
  end_time?: string
  share_url?: string
  questions: Question[]
}

export const useQuestionnaireStore = defineStore('questionnaire', () => {
  const questionnaire = ref<Questionnaire>({
    title: '',
    description: '',
    settings: {},
    questions: []
  })
  const loading = ref(false)
  
  function initQuestionnaire() {
    questionnaire.value = {
      title: '',
      description: '',
      settings: {},
      questions: []
    }
  }
  
  function addQuestion(type: string) {
    const baseQuestion: Question = {
      type,
      title: '',
      options: [],
      required: false,
      sort_order: questionnaire.value.questions.length + 1
    }
    
    switch (type) {
      case 'single':
      case 'multiple':
        baseQuestion.options = [
          { id: 1, text: '选项1' },
          { id: 2, text: '选项2' },
          { id: 3, text: '选项3' },
          { id: 4, text: '选项4' }
        ]
        break
      case 'scale':
        baseQuestion.options = [
          { value: 1, label: '非常不满意' },
          { value: 2, label: '不满意' },
          { value: 3, label: '一般' },
          { value: 4, label: '满意' },
          { value: 5, label: '非常满意' }
        ]
        break
      case 'rating':
        baseQuestion.options = [{ max: 5 }]
        break
    }
    
    questionnaire.value.questions.push(baseQuestion)
  }
  
  function removeQuestion(index: number) {
    questionnaire.value.questions.splice(index, 1)
    // Update sort order
    questionnaire.value.questions.forEach((q, i) => {
      q.sort_order = i + 1
    })
  }
  
  function updateQuestion(index: number, data: Partial<Question>) {
    Object.assign(questionnaire.value.questions[index], data)
  }
  
  function reorderQuestions(newQuestions: Question[]) {
    questionnaire.value.questions = newQuestions
    questionnaire.value.questions.forEach((q, i) => {
      q.sort_order = i + 1
    })
  }
  
  async function fetchQuestionnaire(id: number) {
    loading.value = true
    try {
      const response = await api.get(`/questionnaires/${id}`)
      if (response.code === 0) {
        questionnaire.value = response.data
      }
    } finally {
      loading.value = false
    }
  }
  
  async function saveQuestionnaire() {
    loading.value = true
    try {
      const data = {
        title: questionnaire.value.title,
        description: questionnaire.value.description,
        cover_image: questionnaire.value.cover_image,
        category_id: questionnaire.value.category_id,
        settings: questionnaire.value.settings,
        start_time: questionnaire.value.start_time,
        end_time: questionnaire.value.end_time
      }
      
      let response
      if (questionnaire.value.id) {
        response = await api.put(`/questionnaires/${questionnaire.value.id}`, data)
      } else {
        response = await api.post('/questionnaires', data)
      }
      
      if (response.code === 0) {
        return response.data.id || questionnaire.value.id
      }
      throw new Error(response.message)
    } finally {
      loading.value = false
    }
  }
  
  async function saveQuestions(questionnaireId: number) {
    loading.value = true
    try {
      // Delete existing questions and recreate
      for (const question of questionnaire.value.questions) {
        const data = {
          type: question.type,
          title: question.title,
          description: question.description,
          options: question.options,
          validation: question.validation,
          required: question.required,
          sort_order: question.sort_order,
          logic: question.logic,
          matrix_config: question.matrix_config
        }
        
        if (question.id) {
          await api.put(`/questions/${question.id}`, data)
        } else {
          const response = await api.post(`/questions/questionnaire/${questionnaireId}`, data)
          question.id = response.data.id
        }
      }
    } finally {
      loading.value = false
    }
  }
  
  async function publishQuestionnaire(id: number) {
    const response = await api.post(`/questionnaires/${id}/publish`)
    return response
  }
  
  return {
    questionnaire,
    loading,
    initQuestionnaire,
    addQuestion,
    removeQuestion,
    updateQuestion,
    reorderQuestions,
    fetchQuestionnaire,
    saveQuestionnaire,
    saveQuestions,
    publishQuestionnaire
  }
})
