import { Children, cloneElement } from 'react';
import { GlassButton, GlassCard, GlassLayer } from '../liquid-glass';
import { useIsMobileGlass } from '../../hooks/useMobileGlass';

/**
 * Desktop: full WebGL GlassLayer.
 * Mobile (<= 768px): skipped so CSS handles lightweight glass without canvas/scroll overhead.
 */
export function ResponsiveGlassLayer(props) {
  const isMobile = useIsMobileGlass();
  if (isMobile) return null;
  return <GlassLayer {...props} />;
}

/**
 * Desktop: full WebGL GlassCard.
 * Mobile (<= 768px): lightweight dark surface div with identical layout classes.
 */
export function ResponsiveGlassCard({
  children,
  className = '',
  material,
  surface,
  tintAmount,
  tintColor,
  adaptive,
  tint,
  blur,
  live,
  optics,
  ...rest
}) {
  const isMobile = useIsMobileGlass();
  if (isMobile) {
    return (
      <div data-glass-lite="card" className={className} {...rest}>
        {children}
      </div>
    );
  }
  return (
    <GlassCard
      material={material}
      surface={surface}
      tintAmount={tintAmount}
      tintColor={tintColor}
      adaptive={adaptive}
      tint={tint}
      blur={blur}
      live={live}
      optics={optics}
      className={className}
      {...rest}
    >
      {children}
    </GlassCard>
  );
}

/**
 * Desktop: full WebGL GlassButton.
 * Mobile (<= 768px): lightweight native button/element styled with Liquid Glass CSS.
 */
export function ResponsiveGlassButton({
  children,
  material,
  surface,
  size = 'md',
  icon,
  iconPosition = 'end',
  tint,
  pull,
  asChild = false,
  tempo,
  className = '',
  type = 'button',
  ...rest
}) {
  const isMobile = useIsMobileGlass();
  if (isMobile) {
    const content = (label) => (
      <>
        {icon && iconPosition === 'start' && icon}
        {label}
        {icon && iconPosition === 'end' && icon}
      </>
    );
    if (asChild) {
      const child = Children.only(children);
      return cloneElement(
        child,
        {
          ...rest,
          'data-glass-lite': 'button',
          className: `${child.props.className ?? ''} ${className}`.trim(),
        },
        content(child.props.children)
      );
    }
    return (
      <button
        type={type}
        data-glass-lite="button"
        className={className}
        {...rest}
      >
        {content(children)}
      </button>
    );
  }
  return (
    <GlassButton
      material={material}
      surface={surface}
      size={size}
      icon={icon}
      iconPosition={iconPosition}
      tint={tint}
      pull={pull}
      asChild={asChild}
      tempo={tempo}
      className={className}
      type={type}
      {...rest}
    >
      {children}
    </GlassButton>
  );
}
