import * as React from "react"
import { ImageOff } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Imagem simples. `fittingType="fill"` recorta para preencher a área;
 * `fittingType="fit"` mostra a imagem inteira. Sem imagem, ou se ela não
 * carregar, mostra um ícone no lugar.
 */
const Image = React.forwardRef(
  ({ src, fittingType = "fill", className, onError, ...props }, ref) => {
    const [failed, setFailed] = React.useState(false)

    React.useEffect(() => {
      setFailed(false)
    }, [src])

    if (!src || failed) {
      return (
        <span
          role={props.alt ? "img" : undefined}
          aria-label={props.alt || undefined}
          className={cn("inline-flex items-center justify-center bg-muted text-muted-foreground", className)}
        >
          <ImageOff className="w-6 h-6" />
        </span>
      )
    }

    return (
      <img
        ref={ref}
        src={src}
        loading="lazy"
        className={cn(fittingType === "fit" ? "object-contain" : "object-cover", className)}
        onError={(event) => {
          setFailed(true)
          onError?.(event)
        }}
        {...props}
      />
    )
  }
)
Image.displayName = "Image"

export { Image }
