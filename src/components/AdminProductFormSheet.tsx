import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ImagePlus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  PriceMode,
  Product,
  ProductVariant,
  StoreConfig,
  VisualPreset,
} from '../types';
import { formatARS, getDiscountedPrice } from '../utils/format';
import {
  captureVideoFrameToDataUrl,
  compressFileToDataUrl,
} from '../utils/image';
import { HelpHint } from './HelpHint';
import { ProductVisual } from './ProductVisual';

interface AdminProductFormSheetProps {
  isOpen: boolean;
  editingProduct: Product | null;
  store: StoreConfig;
  onClose: () => void;
  onSave: (product: Product) => void;
  onDelete?: (productId: string) => void;
  onCreateCategory?: (name: string) => void;
}

const VISUAL_PRESETS: { value: VisualPreset; label: string }[] = [
  { value: 'generic', label: 'Genérico limpio' },
  { value: 'tee', label: 'Indumentaria · Remera' },
  { value: 'pants', label: 'Indumentaria · Pantalón' },
  { value: 'cap', label: 'Indumentaria · Gorra' },
  { value: 'bucket', label: 'Pinturería · Balde' },
  { value: 'roller', label: 'Pinturería · Rodillo' },
  { value: 'diagnostic', label: 'Taller · Escáner' },
  { value: 'wheel', label: 'Taller · Rueda' },
  { value: 'engine', label: 'Taller · Motor' },
];

const VARIANT_GROUP_SUGGESTIONS = [
  'Talle',
  'Presentación',
  'Envase',
  'Color',
  'Vehículo',
];

export function AdminProductFormSheet({
  isOpen,
  editingProduct,
  store,
  onClose,
  onSave,
  onDelete,
  onCreateCategory,
}: AdminProductFormSheetProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(store.categories[0] ?? 'General');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryDraft, setNewCategoryDraft] = useState('');
  const [priceMode, setPriceMode] = useState<PriceMode>('fixed');
  const [listPrice, setListPrice] = useState('15000');
  const [unit, setUnit] = useState('x unidad');
  const [badge, setBadge] = useState('');
  const [inStock, setInStock] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [visualPreset, setVisualPreset] = useState<VisualPreset>('generic');
  const [hasVariants, setHasVariants] = useState(false);
  const [variantGroupName, setVariantGroupName] = useState('');
  const [variants, setVariants] = useState<
    { id: string; label: string; priceStr: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  // Camera & gallery states
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [showAdvancedImage, setShowAdvancedImage] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const defaultCategoryRef = useRef(store.categories[0] ?? 'General');
  defaultCategoryRef.current = store.categories[0] ?? 'General';

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraStarting(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      setCameraError(null);
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          'Tu navegador no permite abrir la cámara en vivo desde aquí. Podés usar el selector del teléfono o elegir desde la galería.'
        );
        return;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setCameraStarting(true);
      setCameraOpen(true);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1080 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch {
          // Fallback without facingMode constraint on desktop webcams
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraStarting(false);
      } catch (err) {
        stopCameraStream();
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraError(
            'Permiso de cámara denegado. Habilitá el acceso a la cámara en el candado de la barra de direcciones o subí la foto desde tu galería.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setCameraError(
            'No detectamos ninguna cámara disponible en este dispositivo. Podés elegir una imagen desde tu galería.'
          );
        } else {
          setCameraError(
            'No pudimos iniciar la cámara. Verificá los permisos del navegador o elegí la foto desde tu galería.'
          );
        }
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      return;
    }
    setError(null);
    setCameraError(null);
    setShowAdvancedImage(false);
    setAddingCategory(false);
    setNewCategoryDraft('');
    if (editingProduct) {
      setTitle(editingProduct.title);
      setDescription(editingProduct.description);
      setCategory(editingProduct.category);
      setPriceMode(editingProduct.priceMode);
      setListPrice(String(editingProduct.listPrice || ''));
      setUnit(editingProduct.unit ?? '');
      setBadge(editingProduct.badge ?? '');
      setInStock(editingProduct.inStock);
      const existingImgs = Array.from(
        new Set(
          [
            ...(editingProduct.images ?? []),
            ...(editingProduct.imageUrl ? [editingProduct.imageUrl] : []),
          ].filter(Boolean)
        )
      ).slice(0, 3);
      setImages(existingImgs);
      setImageUrl(existingImgs[0] ?? '');
      setVisualPreset(editingProduct.visualPreset ?? 'generic');
      setHasVariants(editingProduct.variants.length > 0);
      setVariantGroupName(editingProduct.variantGroupName ?? '');
      setVariants(
        editingProduct.variants.map((v) => ({
          id: v.id,
          label: v.label,
          priceStr: v.priceOverride ? String(v.priceOverride) : '',
        }))
      );
    } else {
      setTitle('');
      setDescription('');
      setCategory(defaultCategoryRef.current);
      setPriceMode('fixed');
      setListPrice('15000');
      setUnit('x unidad');
      setBadge('Nuevo');
      setInStock(true);
      setImages([]);
      setImageUrl('');
      setVisualPreset('generic');
      setHasVariants(false);
      setVariantGroupName('');
      setVariants([]);
    }
  }, [isOpen, editingProduct, stopCameraStream]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  if (!isOpen) return null;

  const numericPrice = Math.max(0, parseInt(listPrice.replace(/\D/g, ''), 10) || 0);
  const discountedPreview = getDiscountedPrice(
    numericPrice,
    store.transferDiscountPercent
  );

  const appendPhoto = (dataUrl: string) => {
    setImages((prev) => {
      const next = prev.length >= 3 ? [...prev.slice(0, 2), dataUrl] : [...prev, dataUrl];
      setImageUrl(next[0] ?? '');
      return next;
    });
  };

  const removePhotoAt = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      setImageUrl(next[0] ?? '');
      return next;
    });
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    try {
      const dataUrl = captureVideoFrameToDataUrl(videoRef.current);
      appendPhoto(dataUrl);
      setCameraError(null);
      stopCameraStream();
    } catch {
      setCameraError('No pudimos capturar la foto. Intentá nuevamente.');
    }
  };

  const handleToggleFacing = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startCamera(nextMode);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    setProcessingPhoto(true);
    try {
      const compressed = await compressFileToDataUrl(file);
      appendPhoto(compressed);
      stopCameraStream();
    } catch {
      setCameraError('No pudimos cargar esa imagen. Probá con otro archivo JPG o PNG.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const availableCategories = Array.from(
    new Set(
      [
        ...store.categories,
        ...store.products.map((p) => p.category),
        category,
      ].filter(Boolean)
    )
  );

  const handleConfirmInlineCategory = () => {
    const clean = newCategoryDraft.trim();
    if (!clean) {
      setAddingCategory(false);
      return;
    }
    const existingMatch = availableCategories.find(
      (c) => c.toLowerCase() === clean.toLowerCase()
    );
    const chosen = existingMatch ?? clean;
    if (!existingMatch) {
      onCreateCategory?.(chosen);
    }
    setCategory(chosen);
    setNewCategoryDraft('');
    setAddingCategory(false);
  };

  const handleToggleVariants = () => {
    setHasVariants((prev) => {
      const next = !prev;
      if (next && variants.length === 0) {
        setVariants([
          { id: `var-${Date.now()}-0`, label: '', priceStr: '' },
        ]);
      }
      if (error) setError(null);
      return next;
    });
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: `var-${Date.now()}-${prev.length}`, label: '', priceStr: '' },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Ingresá el nombre del producto.');
      return;
    }
    if (priceMode !== 'consult' && numericPrice <= 0) {
      setError('Ingresá un precio de lista válido mayor a $ 0.');
      return;
    }

    // If the user typed a new category inline and pressed Save directly, honor it automatically
    let resolvedCategory = category.trim() || 'General';
    if (addingCategory && newCategoryDraft.trim()) {
      const inlineCat = newCategoryDraft.trim();
      const existingMatch = availableCategories.find(
        (c) => c.toLowerCase() === inlineCat.toLowerCase()
      );
      resolvedCategory = existingMatch ?? inlineCat;
      if (!existingMatch) {
        onCreateCategory?.(resolvedCategory);
      }
    }

    const cleanedVariants: ProductVariant[] = hasVariants
      ? variants
          .filter((v) => v.label.trim().length > 0)
          .map((v) => {
            const parsedOverride = parseInt(v.priceStr.replace(/\D/g, ''), 10);
            return {
              id: v.id,
              label: v.label.trim(),
              priceOverride:
                !Number.isNaN(parsedOverride) && parsedOverride > 0
                  ? parsedOverride
                  : undefined,
            };
          })
      : [];

    if (hasVariants && cleanedVariants.length === 0) {
      setError(
        'Agregá al menos una opción de variante o desactivá el interruptor de variantes.'
      );
      return;
    }

    const normalizedImages = images.filter((u) => u.trim().length > 0);
    const primaryImage =
      normalizedImages[0] ?? (imageUrl.trim() || undefined);

    const saved: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() ||
        'Consultanos por WhatsApp para más detalles sobre este producto.',
      category: resolvedCategory,
      imageUrl: primaryImage,
      images: normalizedImages.length > 0 ? normalizedImages : undefined,
      visualPreset,
      priceMode,
      listPrice: priceMode === 'consult' ? 0 : numericPrice,
      unit: unit.trim() || undefined,
      inStock,
      badge: badge.trim() || undefined,
      variantGroupName:
        cleanedVariants.length > 0 && variantGroupName.trim()
          ? variantGroupName.trim()
          : undefined,
      variants: cleanedVariants,
    };

    stopCameraStream();
    onSave(saved);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={() => {
        stopCameraStream();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Editar producto' : 'Nuevo producto'}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-[#111827] rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
      >
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <h3 className="text-base font-bold text-[#111827]">
              {editingProduct ? 'Editar producto' : 'Nuevo producto'}
            </h3>
            <HelpHint
              title={
                editingProduct
                  ? 'Editar o eliminar un producto'
                  : 'Publicar un producto nuevo'
              }
              summary={
                editingProduct
                  ? 'Podés actualizar cualquier dato del producto y guardarlo en el acto, o eliminarlo definitivamente.'
                  : 'Completá foto, nombre, categoría y precio para que el producto aparezca inmediatamente en tu vidriera.'
              }
              steps={
                editingProduct
                  ? [
                      'Modificá foto, título, precio, variantes o stock según necesites.',
                      'Tocá "Guardar cambios" para actualizarlo al instante.',
                      'Si querés borrarlo definitivamente del catálogo, tocá el botón rojo del tacho abajo a la izquierda.',
                    ]
                  : [
                      'Sacá una foto con la cámara o elegila desde tu galería.',
                      'Escribí un nombre claro y elegí (o escribí una nueva) categoría.',
                      'Definí el modo de precio y tocá "Crear producto" para publicarlo.',
                    ]
              }
              tip="Si un artículo se agotó temporalmente, te conviene apagar el switch de En stock en vez de borrarlo."
            />
          </div>
          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onClose();
            }}
            aria-label="Cerrar formulario"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Mobile-First Photo Uploader (Camera + Gallery) */}
          <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <span className="text-xs font-semibold text-[#111827]">
                  Foto del producto
                </span>
                <HelpHint
                  title="Cómo cargar una foto del producto"
                  summary="Podés sacar la foto directo con tu celular o subir una que ya tengas guardada en la galería."
                  steps={[
                    'Tocá "Cámara" para abrir el visor en vivo y sacar la foto en el momento (aceptá el permiso cuando te lo pida el navegador).',
                    'Tocá "Galería" para elegir cualquier foto JPG, PNG o WebP de tu teléfono o computadora.',
                    'Si el navegador bloquea la cámara, habilitala en el ícono del candado arriba o usá el botón alternativo de galería.',
                  ]}
                  tip="Fotografiá el producto centrado, con luz natural y sobre fondo neutro; la app lo comprime y encuadra automáticamente."
                />
              </div>
              {images.length > 0 && !cameraOpen && (
                <span className="text-[11px] font-semibold text-[#6B7280] tabular-nums">
                  {images.length}/3 fotos (Quick-Swipe)
                </span>
              )}
            </div>

            {cameraOpen ? (
              <div className="space-y-2.5">
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#111827]">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                  {cameraStarting && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#111827]/80 text-white text-xs font-medium px-4 text-center">
                      Solicitando permiso de cámara...
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleFacing}
                    aria-label="Cambiar cámara frontal o trasera"
                    className="absolute top-2.5 right-2.5 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-xs cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={stopCameraStream}
                    className="h-11 px-4 rounded-xl border border-[#D1D5DB] bg-white text-xs font-semibold text-[#374151] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    disabled={cameraStarting}
                    className="flex-1 h-11 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }}
                  >
                    <Camera className="w-4 h-4" />
                    Tomar foto
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#E5E7EB] shrink-0 bg-white">
                    <ProductVisual
                      imageUrl={imageUrl}
                      visualPreset={visualPreset}
                      alt={title || 'Vista previa del producto'}
                      brandColor={store.primaryColor}
                      className="w-full h-full"
                    />
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void startCamera(facingMode)}
                        disabled={processingPhoto}
                        className="h-11 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98]"
                        style={{
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                        }}
                      >
                        <Camera className="w-4 h-4 shrink-0" />
                        <span>Cámara</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        disabled={processingPhoto}
                        className="h-11 px-2.5 rounded-xl bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <ImagePlus className="w-4 h-4 shrink-0 text-[#4B5563]" />
                        <span>Galería</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-[#6B7280] leading-snug">
                      {processingPhoto
                        ? 'Optimizando imagen...'
                        : 'Subí hasta 3 fotos para activar el deslizamiento Quick-Swipe.'}
                    </p>
                  </div>
                </div>

                {images.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    {images.map((src, idx) => (
                      <div
                        key={`${src.slice(0, 32)}-${idx}`}
                        className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E5E7EB] bg-white shrink-0"
                      >
                        <img
                          src={src}
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold text-center py-0.5">
                            Portada
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhotoAt(idx)}
                          aria-label={`Quitar foto ${idx + 1}`}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Hidden Native File Inputs */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelected}
              className="hidden"
            />
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelected}
              className="hidden"
            />

            {/* Camera Permission / Fallback Banner */}
            {cameraError && (
              <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3 space-y-2">
                <div className="flex items-start gap-2 text-[11.5px] text-[#92400E] leading-snug">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>{cameraError}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => nativeCameraInputRef.current?.click()}
                    className="h-8 px-2.5 rounded-lg bg-white border border-[#FCD34D] text-[11px] font-semibold text-[#92400E] cursor-pointer"
                  >
                    Usar cámara del celular
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="h-8 px-2.5 rounded-lg bg-white border border-[#E5E7EB] text-[11px] font-semibold text-[#374151] cursor-pointer"
                  >
                    Abrir galería
                  </button>
                </div>
              </div>
            )}

            {/* Collapsible Advanced Fallback (Illustration / URL) */}
            <div className="pt-1 border-t border-[#E5E7EB]/80">
              <button
                type="button"
                onClick={() => setShowAdvancedImage((prev) => !prev)}
                className="w-full flex items-center justify-between text-[11px] font-medium text-[#6B7280] hover:text-[#111827] py-0.5 cursor-pointer"
              >
                <span>Ilustración de respaldo o enlace externo (opcional)</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showAdvancedImage ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showAdvancedImage && (
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                      Ilustración sin foto
                    </label>
                    <select
                      value={visualPreset}
                      onChange={(e) =>
                        setVisualPreset(e.target.value as VisualPreset)
                      }
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[#D1D5DB] text-xs text-[#111827] focus:outline-none focus:border-[#111827]"
                    >
                      {VISUAL_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                      URL directa
                    </label>
                    <input
                      type="text"
                      value={imageUrl.startsWith('data:') ? '' : imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#D1D5DB] text-xs text-[#111827] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Nombre del producto *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej. Buzo Algodón Friza Pesada"
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
            />
          </div>

          {/* Category (with live "+ Nueva categoría" creator) + Unit */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="text-xs font-semibold text-[#374151]">
                    Categoría
                  </label>
                  {!addingCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategory(true);
                        setNewCategoryDraft('');
                      }}
                      className="text-[11px] font-bold hover:underline cursor-pointer"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      + Nueva
                    </button>
                  )}
                </div>
                <select
                  value={addingCategory ? '__new__' : category}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setAddingCategory(true);
                      setNewCategoryDraft('');
                    } else {
                      setAddingCategory(false);
                      setCategory(e.target.value);
                    }
                  }}
                  aria-label="Categoría del producto"
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#D1D5DB] text-sm font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__new__">+ Nueva categoría...</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Unidad de medida
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Ej. x unidad, x lata"
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>
            </div>

            {addingCategory && (
              <div className="rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#111827]">
                    Crear nueva categoría en vivo
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCategory(false);
                      setNewCategoryDraft('');
                    }}
                    className="text-[11px] font-semibold text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={newCategoryDraft}
                    onChange={(e) => setNewCategoryDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmInlineCategory();
                      }
                    }}
                    placeholder="Ej. Camperas, Combos, Ofertas..."
                    className="flex-1 h-9 px-3 rounded-lg bg-white border border-[#D1D5DB] text-xs font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmInlineCategory}
                    disabled={!newCategoryDraft.trim()}
                    className="h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-45"
                    style={{
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }}
                  >
                    Crear
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Price Mode */}
          <div>
            <div className="flex items-center gap-1 mb-1.5">
              <label className="block text-xs font-semibold text-[#374151]">
                Modo de precio
              </label>
              <HelpHint
                title="Modos de precio disponibles"
                summary="Elegí cómo se muestra el precio en la vidriera según el tipo de producto o servicio que vendés."
                steps={[
                  'Fijo: muestra el importe exacto (con descuento por transferencia calculado automáticamente).',
                  'Desde $...: agrega la palabra "Desde" antes del precio cuando varía según modelo, talle especial o vehículo.',
                  'A consultar: oculta el precio y cambia el botón por "Consultar por WhatsApp" para presupuestar directo.',
                ]}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F3F4F6]">
              {(
                [
                  { id: 'fixed', label: 'Fijo' },
                  { id: 'from', label: 'Desde $...' },
                  { id: 'consult', label: 'A consultar' },
                ] as { id: PriceMode; label: string }[]
              ).map((option) => {
                const active = priceMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPriceMode(option.id)}
                    className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Base List Price */}
          {priceMode !== 'consult' && (
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                Precio de lista ($ ARS) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B7280]">
                  $
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={listPrice}
                  onChange={(e) => {
                    setListPrice(e.target.value.replace(/[^\d]/g, ''));
                    if (error) setError(null);
                  }}
                  placeholder="15000"
                  className="w-full h-11 pl-8 pr-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm font-semibold tabular-nums text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>
              {store.transferDiscountPercent > 0 && numericPrice > 0 && (
                <p className="mt-1 text-[11.5px] text-[#15803D] font-medium tabular-nums">
                  En vidriera se verá {formatARS(discountedPreview)} en Efectivo /
                  Transf. (-{store.transferDiscountPercent}%)
                </p>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Descripción breve
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Características principales, materiales o aclaraciones..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:border-[#111827] resize-none"
            />
          </div>

          {/* Badge + Stock */}
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                Destacado (opcional)
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Ej. Nuevo"
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
              />
            </div>

            <div className="h-11 px-3 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#374151]">En stock</span>
              <button
                type="button"
                role="switch"
                aria-checked={inStock}
                onClick={() => setInStock((prev) => !prev)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  inStock ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    inStock ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Multi-Industry Generic Variants Constructor */}
          <div className="pt-2 border-t border-[#E5E7EB] space-y-3">
            <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-[#111827] leading-snug">
                    Este producto tiene variantes (talles, tamaños, presentaciones, etc.)
                  </span>
                  <HelpHint
                    title="Constructor de variantes multi-rubro"
                    summary="Permite ofrecer opciones como Talles, Presentaciones, Envases, Colores o Vehículos con precio heredado o propio."
                    steps={[
                      'Activá el interruptor y escribí la etiqueta (ej. "Talle", "Presentación" o "Envase").',
                      'Agregá cada opción con "+ Agregar opción" (ej. S, M, L o 1 Litro, 4 Litros).',
                      'Si dejás el precio específico vacío, la opción hereda el precio base. Si ingresás un monto, reemplaza al base y calcula el descuento automático.',
                    ]}
                  />
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">
                  {hasVariants
                    ? 'Tus clientes elegirán la opción en la ficha del producto.'
                    : 'Sin variantes se habilita el botón + rápido de 1 toque.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={hasVariants}
                aria-label="Este producto tiene variantes"
                onClick={handleToggleVariants}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 mt-0.5 ${
                  hasVariants ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    hasVariants ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {hasVariants && (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 space-y-3.5">
                {/* 1. Custom Variant Label */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#374151]">
                    Nombre de la variante (Etiqueta libre)
                  </label>
                  <input
                    type="text"
                    value={variantGroupName}
                    onChange={(e) => setVariantGroupName(e.target.value)}
                    placeholder="Ej: Talle, Presentación, Envase, Color, Vehículo"
                    className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] focus:bg-white focus:border-[#111827] text-xs font-medium text-[#111827] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {VARIANT_GROUP_SUGGESTIONS.map((suggestion) => {
                      const active =
                        variantGroupName.trim().toLowerCase() ===
                        suggestion.toLowerCase();
                      return (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => setVariantGroupName(suggestion)}
                          className={`h-6 px-2.5 rounded-full text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'border-transparent'
                              : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#4B5563] hover:bg-white'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--brand-primary)',
                                  color: 'var(--brand-primary-fg)',
                                }
                              : undefined
                          }
                        >
                          {suggestion}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Dynamic Options List */}
                <div className="space-y-2 pt-2 border-t border-[#F3F4F6]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B7280] px-0.5">
                    <span>Opciones disponibles</span>
                    {priceMode !== 'consult' && (
                      <span>Precio específico (opc.)</span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {variants.map((variant, idx) => {
                      const parsedOverride = parseInt(
                        variant.priceStr.replace(/\D/g, ''),
                        10
                      );
                      const hasCustomPrice =
                        !Number.isNaN(parsedOverride) && parsedOverride > 0;
                      const customDiscounted = hasCustomPrice
                        ? getDiscountedPrice(
                            parsedOverride,
                            store.transferDiscountPercent
                          )
                        : 0;

                      return (
                        <div key={variant.id} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={variant.label}
                              onChange={(e) => {
                                setVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx
                                      ? { ...v, label: e.target.value }
                                      : v
                                  )
                                );
                                if (error) setError(null);
                              }}
                              placeholder="Ej: S, M, 1 Litro, 4 Litros, Bidón 5L"
                              aria-label={`Nombre de opción ${idx + 1}`}
                              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
                            />

                            {priceMode !== 'consult' && (
                              <div className="relative w-28 shrink-0">
                                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6B7280]">
                                  $
                                </span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={variant.priceStr}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((v, i) =>
                                        i === idx
                                          ? {
                                              ...v,
                                              priceStr: e.target.value.replace(
                                                /[^\d]/g,
                                                ''
                                              ),
                                            }
                                          : v
                                      )
                                    )
                                  }
                                  placeholder="Hereda base"
                                  aria-label={`Precio opcional de opción ${idx + 1}`}
                                  className="w-full h-10 pl-6 pr-2 rounded-xl bg-white border border-[#D1D5DB] text-xs font-semibold tabular-nums text-[#111827] placeholder:font-normal placeholder:text-[10.5px] focus:outline-none focus:border-[#111827]"
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setVariants((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              aria-label="Eliminar opción"
                              className="w-9 h-10 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-[#FEF2F2] hover:border-[#FECACA] flex items-center justify-center text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {priceMode !== 'consult' &&
                            hasCustomPrice &&
                            store.transferDiscountPercent > 0 && (
                              <p className="text-[10.5px] text-[#15803D] font-medium tabular-nums pl-1">
                                Con -{store.transferDiscountPercent}% Efvo/Transf.:{' '}
                                <strong>{formatARS(customDiscounted)}</strong>
                              </p>
                            )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddVariant}
                    className="w-full h-10 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F8F9FA] hover:bg-white hover:border-[#111827] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar opción
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}
        </div>

        {/* Form Footer */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5 flex items-center gap-2.5">
          {editingProduct && onDelete && (
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                onDelete(editingProduct.id);
                onClose();
              }}
              aria-label="Eliminar producto"
              className="h-12 px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            disabled={processingPhoto}
            className="flex-1 h-12 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            {editingProduct ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </div>
      </form>
    </div>
  );
}
