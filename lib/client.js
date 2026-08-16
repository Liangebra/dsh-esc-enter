/* global window, document */
// dsh-esc-enter browser bundle: opencode-style Esc-to-cancel.
// Esc 在 agent 运行中取消当前回合（Session.cancel，保留队列里的后续工作）；
// 空闲时不拦截 Esc（让菜单/弹层照常关闭）。Enter-while-busy 由 DSH 内置的
// 「Enter behavior while busy」设置（queue / steer）负责，本插件不重复实现。
window.__ModuleLoader__.load({
  id: 'dsh-esc-enter',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')
    const { useEffect } = React

    const name = 'dsh-esc-enter'

    function apply(ctx) {
      const slots = ctx.get('slots')
      if (slots === undefined) return

      slots.inject('conversation.composer.dock', () => slots.register(
        { name: 'conversation.composer.dock', id: 'esc-enter' },
        (props) => {
          // InputZone owner props: { session: ConversationSnapshot, input: InputState }；
          // ConversationSnapshot.running 表示该会话 agent 是否在跑。
          const running = !!(props.session && props.session.running === true)

          useEffect(() => {
            if (!running) return

            const onKey = (e) => {
              if (e.key !== 'Escape' && e.key !== 'Esc') return

              const sessions = ctx.get('sessions')
              const binding = sessions && typeof sessions.binding === 'function'
                ? sessions.binding(props.sessionId)
                : undefined
              const session = binding && binding.session
              if (!session || typeof session.cancel !== 'function') return

              e.preventDefault()
              e.stopPropagation()
              session.cancel().catch(() => {})
            }

            document.addEventListener('keydown', onKey, true)
            return () => document.removeEventListener('keydown', onKey, true)
          }, [running, props.sessionId])

          return null
        },
      ))
    }

    module.exports = { name, apply }
    return module.exports
  },
})
