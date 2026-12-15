export type ActionPromptTone = 'default' | 'warn'

export interface ActionPromptView {
  key: string
  label: string
  requirement?: string
  tone: ActionPromptTone
}

export interface ActionPromptInput {
  action: string
  target?: string
  requirement?: string
  tone?: ActionPromptTone
}

export function actionPromptView(input: ActionPromptInput): ActionPromptView | null {
  if (!input.action.trim()) return null
  const label = input.target ? `${input.action} ${input.target}` : input.action
  return {
    key: 'E',
    label,
    requirement: input.requirement,
    tone: input.tone ?? 'default',
  }
}