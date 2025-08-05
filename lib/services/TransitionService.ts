export class TransitionService {
  private static readonly TRANSITION_DURATION = 300

  static async fadeOut(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      element.style.transition = `opacity ${this.TRANSITION_DURATION}ms ease-out`
      element.style.opacity = "0"

      setTimeout(() => {
        resolve()
      }, this.TRANSITION_DURATION)
    })
  }

  static async fadeIn(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      element.style.opacity = "0"
      element.style.transition = `opacity ${this.TRANSITION_DURATION}ms ease-in`

      // Force reflow
      element.offsetHeight

      element.style.opacity = "1"

      setTimeout(() => {
        resolve()
      }, this.TRANSITION_DURATION)
    })
  }

  static async slideUp(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      element.style.transition = `transform ${this.TRANSITION_DURATION}ms ease-out, opacity ${this.TRANSITION_DURATION}ms ease-out`
      element.style.transform = "translateY(-20px)"
      element.style.opacity = "0"

      setTimeout(() => {
        resolve()
      }, this.TRANSITION_DURATION)
    })
  }

  static async slideDown(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      element.style.transform = "translateY(-20px)"
      element.style.opacity = "0"
      element.style.transition = `transform ${this.TRANSITION_DURATION}ms ease-in, opacity ${this.TRANSITION_DURATION}ms ease-in`

      // Force reflow
      element.offsetHeight

      element.style.transform = "translateY(0)"
      element.style.opacity = "1"

      setTimeout(() => {
        resolve()
      }, this.TRANSITION_DURATION)
    })
  }

  static async scaleIn(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      element.style.transform = "scale(0.95)"
      element.style.opacity = "0"
      element.style.transition = `transform ${this.TRANSITION_DURATION}ms ease-out, opacity ${this.TRANSITION_DURATION}ms ease-out`

      // Force reflow
      element.offsetHeight

      element.style.transform = "scale(1)"
      element.style.opacity = "1"

      setTimeout(() => {
        resolve()
      }, this.TRANSITION_DURATION)
    })
  }

  static createLoadingSpinner(): HTMLElement {
    const spinner = document.createElement("div")
    spinner.className = "flex items-center justify-center p-8"
    spinner.innerHTML = `
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    `
    return spinner
  }

  static createSuccessMessage(message: string): HTMLElement {
    const success = document.createElement("div")
    success.className = "flex items-center justify-center p-4 bg-green-50 border border-green-200 rounded-lg"
    success.innerHTML = `
      <div class="flex items-center space-x-2 text-green-700">
        <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
        </svg>
        <span>${message}</span>
      </div>
    `
    return success
  }
}
