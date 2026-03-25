declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'vue-draggable-plus' {
  import { DefineComponent } from 'vue'
  export const VueDraggable: DefineComponent<any, any, any>
}
