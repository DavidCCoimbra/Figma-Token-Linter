export interface MenuItem<Value extends string> {
  value: Value
  label: string
  testId: string
  isDisabled?: boolean
}

export type MenuVariant = 'scope-picker' | 'dropdown'
