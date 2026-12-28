/* Legacy dock fallback. Modern Web handles the complete interaction. */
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

    const mounted = new WeakSet()
    function apply(ctx) {
      const shortcuts = ctx.get('shortcuts')
      if (typeof shortcuts?.observeFixedInput === 'function') return
      const slots = ctx.get('slots')
      if (!slots?.inject || !slots.register || mounted.has(slots)) return
      mounted.add(slots)
      ctx.effect?.(() => () => mounted.delete(slots))

      slots.inject('conversation.composer.dock', () => slots.register(
        { name: 'conversation.composer.dock', id: 'esc-enter' },
        (props) => {
          // owner props: { session: ConversationSnapshot, input: InputState }；
          // standard props: useSession/useInput/inputActions/sessionId/useProjection …
          const running = !!(props.session && props.session.running === true)

          // 追加按钮需要草稿非空：通过 useInput hook 响应式取当前草稿与待发队列。
          const inputState = props.useInput ? props.useInput(s => s) : props.input
          const draft = typeof inputState?.draft === 'string' ? inputState.draft : ''
          const queuedCount = inputState?.queue?.length || 0
          const dock = React.useRef(null)
          const busy = React.useRef(false)
          const session = ctx.get('sessions')?.binding?.(props.sessionId)?.session
          const ready = running && typeof session?.cancel === 'function'
          const run = async action => {
            if (busy.current) return
            busy.current = true
            try { await action() }
            catch (error) { console.warn('dsh-esc-enter', error) }
            finally { busy.current = false }
          }
          const cancel = () => {
            if (ready && session.getSnapshot?.()?.running !== false) void run(() => session.cancel())
          }
          const canAppend = !!draft.trim() && typeof props.inputActions?.submit === 'function'
          const append = () => {
            if (running && canAppend) void run(() => props.inputActions.submit())
          }
          useEffect(() => {
            if (!ready) return
            const root = dock.current?.closest('[data-conversation-session]')
            if (!root || root.dataset.conversationSession !== props.sessionId) return
            const onKey = e => {
              if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || e.isComposing ||
                  e.keyCode === 229 || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey ||
                  e.target?.closest?.('[data-conversation-session]') !== root ||
                  e.target.closest('dialog,[role=dialog],[role=menu],[aria-expanded=true],.xterm,[inert],[data-approval-key]') ||
                  root.ownerDocument.querySelector('[aria-modal=true],dialog[open]')) return
              e.preventDefault()
              cancel()
            }
            root.addEventListener('keydown', onKey)
            return () => root.removeEventListener('keydown', onKey)
          }, [ready, session, props.sessionId])

          // 空闲不渲染；运行中渲染追加/停止两按钮（+ 待发队列角标）。
          if (!ready) return null
          return React.createElement(
            'div',
            { ref: dock, style: { display: 'inline-flex', gap: 6, marginLeft: 8, alignItems: 'center' } },
            React.createElement(
              'button',
              {
                type: 'button',
                onClick: append,
                disabled: !canAppend,
                'aria-label': '追加当前指令到队列',
                title: '追加：把当前草稿作为下一条指令加入队列',
                style: dockBtnStyle,
              },
              '追加',
            ),
            // 已追加 N 条待发角标（input.queue 有内容时显示，验证"追加进队列"成功）。
            queuedCount > 0 ? React.createElement(
              'span',
              {
                'aria-hidden': true,
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: 20,
                  padding: '0 7px',
                  borderRadius: 10,
                  background: 'var(--dsw-alias-bg-fill-business, rgba(86,134,254,.18))',
                  color: 'var(--dsw-alias-state-business-primary, #7aa2ff)',
                  fontSize: 10,
                  lineHeight: '16px',
                  whiteSpace: 'nowrap',
                },
              },
              `已追加 ${queuedCount} 条待发`,
            ) : null,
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
