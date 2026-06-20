import { motion, useDragControls } from 'framer-motion';
import { X, Minus, Square, Minimize2 } from 'lucide-react';
import { useWindowStore } from '../store';

const WindowFrame = ({ children, window: win }) => {
  const { 
    closeWindow, 
    focusWindow, 
    toggleMinimize, 
    toggleMaximize, 
    activeWindowId,
    updateWindowPosition,
    updateWindowSize
  } = useWindowStore();

  const dragControls = useDragControls();
  const isActive = activeWindowId === win?.id;

  if (win?.minimized) return null;

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ 
        scale: 1, 
        opacity: 1,
        width: win?.maximized ? '100%' : (win?.size?.width || 800),
        height: win?.maximized ? 'calc(100vh - 48px)' : (win?.size?.height || 600),
        x: win?.maximized ? 0 : (win?.position?.x || 0),
        y: win?.maximized ? 0 : (win?.position?.y || 0),
        zIndex: win?.zIndex || 10,
      }}
      drag={!win.maximized}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      onDragEnd={(_, info) => {
        updateWindowPosition(win.id, { 
          x: win.position.x + info.offset.x, 
          y: win.position.y + info.offset.y 
        });
      }}
      transition={{ 
        type: 'spring', 
        damping: 30, 
        stiffness: 400,
        mass: 0.8,
        opacity: { duration: 0.2 },
        // Disable layout animations for performance during drag
        x: { duration: 0 },
        y: { duration: 0 }
      }}
      className={`absolute flex flex-col glass overflow-hidden rounded-2xl window-shadow border border-white/20 will-change-transform ${isActive ? 'ring-2 ring-white/20' : 'opacity-90'}`}
      onMouseDown={() => focusWindow(win.id)}
      style={{
        position: 'absolute',
        top: 0,
        left: 0
      }}
    >
      {/* Title Bar */}
      <div 
        className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10 cursor-default select-none group active:cursor-grabbing"
        onPointerDown={(e) => !win.maximized && dragControls.start(e)}
      >
        <div className="flex items-center space-x-2">
          {win.icon && (typeof win.icon === 'function' || (typeof win.icon === 'object' && win.icon.$$typeof)) && (
            (() => {
              const Icon = win.icon;
              return <Icon size={16} className="text-white/70" />;
            })()
          )}
          <span className="text-sm font-medium text-white/90">{win.title}</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <button 
            onClick={(e) => { e.stopPropagation(); toggleMinimize(win.id); }}
            className="p-1.5 hover:bg-white/10 rounded-md transition-colors text-white/70"
          >
            <Minus size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); toggleMaximize(win.id); }}
            className="p-1.5 hover:bg-white/10 rounded-md transition-colors text-white/70"
          >
            {win.maximized ? <Minimize2 size={14} /> : <Square size={14} />}
          </button>
          <button 
            onClick={(e) => { 
              e.stopPropagation(); 
              if (win.onCloseAttempt) {
                win.onCloseAttempt();
              } else {
                closeWindow(win.id);
              }
            }}
            className="p-1.5 hover:bg-red-500/80 hover:text-white rounded-md transition-colors text-white/70"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto bg-black/20 backdrop-blur-md relative">
        {/* Transparent overlay to capture mouse events when dragging over iframes */}
        {isActive && (
            <div className="absolute inset-0 pointer-events-none z-0" />
        )}
        <div className="relative z-10 h-full">
            {children}
        </div>
      </div>

      {/* Resize Handle */}
      {!win.maximized && (
        <div 
          className="absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize z-50 group/resize"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startY = e.clientY;
            const startWidth = win.size.width;
            const startHeight = win.size.height;

            const onMouseMove = (moveE) => {
              const newWidth = Math.max(400, startWidth + (moveE.clientX - startX));
              const newHeight = Math.max(300, startHeight + (moveE.clientY - startY));
              updateWindowSize(win.id, { width: newWidth, height: newHeight });
            };

            const onMouseUp = () => {
              document.removeEventListener('mousemove', onMouseMove);
              document.removeEventListener('mouseup', onMouseUp);
            };

            document.addEventListener('mousemove', onMouseMove, { passive: true });
            document.addEventListener('mouseup', onMouseUp);
          }}
        >
          <div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-white/20 group-hover/resize:border-white/60 transition-colors" />
        </div>
      )}
    </motion.div>
  );
};

export default WindowFrame;
