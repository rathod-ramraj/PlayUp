import { Children, cloneElement } from 'react';
import { GlassButton, GlassCard, GlassLayer } from '../liquid-glass';
import { useLiquidGlassEnabled } from '../../hooks/useLiquidGlassSetting';
import { useIsMobileGlass } from '../../hooks/useMobileGlass';

/**
 * Desktop (with Liquid Glass enabled): full WebGL GlassLayer.
 * Mobile or Glass Effects disabled: skipped so lightweight CSS handles surfaces without canvas/scroll overhead.
 */
export function ResponsiveGlassLayer(props) {
  const isMobile = useIsMobileGlass();
  const [glassEnabled] = useLiquidGlassEnabled();
  if (isMobile || !glassEnabled) return null;
  return <GlassLayer {...props} />;
}

/**
 * Desktop (with Liquid Glass enabled): full WebGL GlassCard.
 * Mobile or Glass Effects disabled: lightweight dark surface div with identical layout classes.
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
  const [glassEnabled] = useLiquidGlassEnabled();
  if (isMobile || !glassEnabled) {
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
 * Desktop (with Liquid Glass enabled): full WebGL GlassButton.
 * Mobile or Glass Effects disabled: lightweight native button/element styled cleanly without WebGL or blur.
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
  const [glassEnabled] = useLiquidGlassEnabled();
  if (isMobile || !glassEnabled) {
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
