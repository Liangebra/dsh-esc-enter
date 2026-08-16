/* global window, document */
// dsh-esc-enter browser bundle: opencode-style Esc-to-cancel + 追加/停止 buttons.
// - Esc 在 agent 运行中取消当前回合（Session.cancel，保留队列里的后续工作）；
// - 运行中在 composer dock 渲染「追加 / 停止」两个按钮：
//   · 追加：把当前输入框草稿追加为队列指令（inputActions.submit()，busy-append 路径）；
//   · 停止：取消当前回合（与 Esc / 宿主停止按钮同一路径，session.cancel()）。
// 空闲时不拦截 Esc、也不渲染按钮（让菜单/弹层照常关闭，保持 composer 干净）。
// Enter-while-busy 由 DSH 内置的「Enter behavior while busy」设置（queue / steer）负责，
// 本插件不重复实现。
window.__ModuleLoader__.load({
  id: 'dsh-esc-enter',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')
    const { useEffect } = React

    const name = 'dsh-esc-enter'

    // 追加/停止按钮的最小样式（跟随 DSH 设计令牌，视觉轻量）。
    const dockBtnStyle = {
      display: 'inline-flex',
      alignItems: 'center',
      height: 24,
      padding: '0 10px',
      boxSizing: 'border-box',
      border: '1px solid var(--dsw-alias-line-normal, rgba(255,255,255,.12))',
      borderRadius: 7,
      background: 'transparent',
      color: 'var(--dsw-alias-label-secondary, #c8cdd8)',
      fontSize: 11,
      lineHeight: '20px',
      fontFamily: 'inherit',
      cursor: 'pointer',
    }
    const dockBtnStopStyle = { ...dockBtnStyle, color: 'var(--dsw-alias-state-danger, #ff6b6b)' }

    function apply(ctx) {
      const slots = ctx.get('slots')
      if (slots === undefined) return

      slots.inject('conversation.composer.dock', () => slots.register(
        { name: 'conversation.composer.dock', id: 'esc-enter' },
        (props) => {
          // owner props: { session: ConversationSnapshot, input: InputState }；
          // standard props: useSession/useInput/inputActions/sessionId/useProjection …
          const running = !!(props.session && props.session.running === true)

          // 追加按钮需要草稿非空：通过 useInput hook 响应式取当前草稿。
          const useInput = props.useInput
          const draft = useInput !== undefined
            ? (useInput((s) => (s && s.draft) || '') || '')
            : ((props.input && props.input.draft) || '')

          // 停止：与 Esc 同一路径（sessions.binding(sessionId).session.cancel()）。
          const cancel = () => {
            const sessions = ctx.get('sessions')
            const binding = sessions && typeof sessions.binding === 'function'
              ? sessions.binding(props.sessionId)
              : undefined
            const session = binding && binding.session
            if (!session || typeof session.cancel !== 'function') return
            session.cancel().catch(() => {})
          }

          // 追加：把当前草稿提交为队列指令（busy-append 路径）。
          const append = () => {
            if (!props.inputActions || typeof props.inputActions.submit !== 'function') return
            if (draft.trim() === '') return
            props.inputActions.submit()
          }

          // Esc 取消回合（保留既有行为，仅运行中注册）。
          // NOTE: cancel() 在闭包里引用了 props.sessionId —— 与 running 一起作依赖。
          useEffect(() => {
            if (!running) return

            const onKey = (e) => {
              if (e.key !== 'Escape' && e.key !== 'Esc') return
              e.preventDefault()
              e.stopPropagation()
              cancel()
            }

            document.addEventListener('keydown', onKey, true)
            return () => document.removeEventListener('keydown', onKey, true)
          }, [running, props.sessionId])

          // 空闲不渲染；运行中渲染追加/停止两按钮。
          if (!running) return null
          return React.createElement(
            'div',
            { style: { display: 'inline-flex', gap: 6, marginLeft: 8, alignItems: 'center' } },
            React.createElement(
              'button',
              {
                type: 'button',
                onClick: append,
                disabled: draft.trim() === '',
                'aria-label': '追加当前指令到队列',
                title: '追加：把当前草稿作为下一条指令加入队列',
                style: dockBtnStyle,
              },
              '追加',
            ),
            React.createElement(
              'button',
              {
                type: 'button',
                onClick: cancel,
                'aria-label': '停止当前回合',
                title: '停止：取消当前回合（保留队列）',
                style: dockBtnStopStyle,
              },
              '停止',
            ),
          )
        },
      ))
    }

    module.exports = { name, apply }
    return module.exports
  },
})
