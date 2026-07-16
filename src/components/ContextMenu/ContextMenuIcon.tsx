import { cn } from '../../lib/utils'

interface ContextMenuIconProps {
  open: boolean
  variant: 'horizontal' | 'vertical'
}

const dotSize = 3.5
const lineWidth = 16
const lineHeight = 2.5
const spacing = 7

export function ContextMenuIcon({ open, variant }: ContextMenuIconProps) {
  const isHorizontal = variant === 'horizontal'

  return (
    <span className="relative inline-block" style={{ width: 24, height: 24 }}>
      {[0, 1, 2].map((i) => {
        const offset = (i - 1) * spacing
        const isCenter = i === 1

        const closedTransform = isHorizontal
          ? `translate(-50%, -50%) translateX(${offset}px)`
          : `translate(-50%, -50%) translateY(${offset}px)`

        const openTransform = isCenter
          ? 'translate(-50%, -50%) scale(0)'
          : `translate(-50%, -50%) rotate(${i === 0 ? 45 : -45}deg)`

        return (
          <span
            key={i}
            className={cn(
              'absolute left-1/2 top-1/2 block bg-current transition-all duration-200 ease-in-out',
            )}
            style={
              open
                ? {
                    width: isCenter ? dotSize : lineWidth,
                    height: isCenter ? dotSize : lineHeight,
                    borderRadius: isCenter ? dotSize / 2 : lineHeight / 2,
                    transform: openTransform,
                    opacity: isCenter ? 0 : 1,
                  }
                : {
                    width: dotSize,
                    height: dotSize,
                    borderRadius: dotSize / 2,
                    transform: closedTransform,
                    opacity: 1,
                  }
            }
          />
        )
      })}
    </span>
  )
}
