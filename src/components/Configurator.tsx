import { useState, useMemo, useCallback, useEffect } from 'react';
import type { ConfiguratorOption, ConfiguratorOptionAddition, ConfiguratorOptionMultiplier, SizeInput } from '@/domain/types';
import { computeConfiguratorPrice, formatCurrency } from '@/domain';

const STORAGE_KEY = 'product-catalog-configurator';

/** Format a numeric string to 2 decimal places for currency display. */
function formatCurrencyInputVal(s: string): string {
  if (s === '') return s;
  const n = Number(s);
  if (Number.isNaN(n)) return s;
  return n.toFixed(2);
}

/** Format a number to 2 decimal places for display in currency inputs. */
function toTwoDecimals(n: number): string {
  return Number(n).toFixed(2);
}

/** Allow only digits and at most one decimal point. */
function sanitizeCurrencyInput(s: string): string {
  const v = s.replace(/[^0-9.]/g, '');
  const parts = v.split('.');
  if (parts.length <= 2) return v;
  return parts[0] + '.' + parts.slice(1).join('');
}

interface MaterialEntry {
  id: string;
  price: string;
  parentSheetWidth: string;
  parentSheetLength: string;
}
interface SizeEntry {
  id: string;
  width: string;
  length: string;
}

let nextMaterialId = 1;
let nextSizeId = 1;
let nextOptionId = 1;
function newMaterial(): MaterialEntry {
  return { id: `mat-${nextMaterialId++}`, price: '', parentSheetWidth: '', parentSheetLength: '' };
}
function newSize(): SizeEntry {
  return { id: `size-${nextSizeId++}`, width: '', length: '' };
}
function newMultiplierOption(): ConfiguratorOption {
  return {
    id: `opt-${nextOptionId++}`,
    name: '',
    type: 'multiplier',
    multiplier: 1,
    selected: false,
  };
}
function newAdditionOption(): ConfiguratorOption {
  return {
    id: `opt-${nextOptionId++}`,
    name: '',
    type: 'addition',
    base: 0,
    price: 0,
    incrementQty: 1,
    selected: false,
  };
}

function loadSavedState(): {
  materials: MaterialEntry[];
  selectedMaterialId: string;
  sizes: SizeEntry[];
  selectedSizeId: string;
  options: ConfiguratorOption[];
  quantity: string;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const data = JSON.parse(raw);

    // Migrate from old single material/size to lists
    let materials: MaterialEntry[];
    let selectedMaterialId: string;
    if (Array.isArray(data.materials) && data.materials.length > 0) {
      materials = data.materials.map((m: MaterialEntry) => ({
        id: String(m.id),
        price: typeof m.price === 'string' ? m.price : String(m.price ?? ''),
        parentSheetWidth: typeof m.parentSheetWidth === 'string' ? m.parentSheetWidth : '',
        parentSheetLength: typeof m.parentSheetLength === 'string' ? m.parentSheetLength : '',
      }));
      selectedMaterialId = typeof data.selectedMaterialId === 'string' && materials.some((m) => m.id === data.selectedMaterialId)
        ? data.selectedMaterialId
        : materials[0].id;
      const maxMatId = materials.reduce((max, m) => {
        const n = parseInt(String(m.id).replace(/\D/g, ''), 10);
        return isNaN(n) ? max : Math.max(max, n);
      }, 0);
      nextMaterialId = maxMatId + 1;
    } else {
      const mat = newMaterial();
      mat.price = typeof data.materialPrice === 'string' ? data.materialPrice : '';
      mat.parentSheetWidth = typeof data.parentSheetWidthStr === 'string' ? data.parentSheetWidthStr : '';
      mat.parentSheetLength = typeof data.parentSheetLengthStr === 'string' ? data.parentSheetLengthStr : '';
      materials = [mat];
      selectedMaterialId = mat.id;
    }

    let sizes: SizeEntry[];
    let selectedSizeId: string;
    if (Array.isArray(data.sizes) && data.sizes.length > 0) {
      sizes = data.sizes.map((s: SizeEntry) => ({
        id: String(s.id),
        width: typeof s.width === 'string' ? s.width : String(s.width ?? ''),
        length: typeof s.length === 'string' ? s.length : String(s.length ?? ''),
      }));
      selectedSizeId = typeof data.selectedSizeId === 'string' && sizes.some((s) => s.id === data.selectedSizeId)
        ? data.selectedSizeId
        : sizes[0].id;
      const maxSzId = sizes.reduce((max, s) => {
        const n = parseInt(String(s.id).replace(/\D/g, ''), 10);
        return isNaN(n) ? max : Math.max(max, n);
      }, 0);
      nextSizeId = maxSzId + 1;
    } else {
      const sz = newSize();
      sz.width = typeof data.sizeWidthStr === 'string' ? data.sizeWidthStr : '';
      sz.length = typeof data.sizeLengthStr === 'string' ? data.sizeLengthStr : '';
      sizes = [sz];
      selectedSizeId = sz.id;
    }

    const options = Array.isArray(data.options)
      ? data.options.filter(
          (o: unknown): o is ConfiguratorOption =>
            o != null && typeof o === 'object' && 'id' in o && 'name' in o && 'selected' in o
        ).map((o: ConfiguratorOption & { type?: string; multiplier?: number; base?: number; price?: number; incrementQty?: number }) => {
          const type = o.type === 'multiplier' ? 'multiplier' : 'addition';
          if (type === 'multiplier') {
            return {
              id: String(o.id),
              name: String(o.name),
              type: 'multiplier' as const,
              multiplier: Math.max(0, Number(o.multiplier) ?? 1),
              selected: Boolean(o.selected),
            };
          }
          return {
            id: String(o.id),
            name: String(o.name),
            type: 'addition' as const,
            base: Math.round((Number(o.base) || 0) * 100) / 100,
            price: Math.round((Number(o.price) || 0) * 100) / 100,
            incrementQty: Math.max(1, Math.floor(Number(o.incrementQty) || 1)),
            selected: Boolean(o.selected),
          };
        })
      : [newMultiplierOption(), newAdditionOption()];
    const finalOptions = options.length > 0 ? options : [newMultiplierOption(), newAdditionOption()];
    if (finalOptions.length > 0) {
      const maxId = finalOptions.reduce((max, o) => {
        const n = parseInt(String(o.id).replace(/\D/g, ''), 10);
        return isNaN(n) ? max : Math.max(max, n);
      }, 0);
      nextOptionId = maxId + 1;
    }
    return {
      materials,
      selectedMaterialId,
      sizes,
      selectedSizeId,
      options: finalOptions,
      quantity: typeof data.quantity === 'string' ? data.quantity : '1',
    };
  } catch {
    return getDefaultState();
  }
}

function getDefaultState() {
  const mat = newMaterial();
  const sz = newSize();
  return {
    materials: [mat],
    selectedMaterialId: mat.id,
    sizes: [sz],
    selectedSizeId: sz.id,
    options: [newMultiplierOption(), newAdditionOption()],
    quantity: '1',
  };
}

let savedState: ReturnType<typeof loadSavedState> | null = null;
function getSavedState() {
  if (!savedState) savedState = loadSavedState();
  return savedState;
}

export default function Configurator() {
  const [materials, setMaterials] = useState<MaterialEntry[]>(() => getSavedState().materials);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(() => getSavedState().selectedMaterialId);
  const [sizes, setSizes] = useState<SizeEntry[]>(() => getSavedState().sizes);
  const [selectedSizeId, setSelectedSizeId] = useState<string>(() => getSavedState().selectedSizeId);
  const [options, setOptions] = useState<ConfiguratorOption[]>(() => getSavedState().options);
  const [quantity, setQuantity] = useState<string>(() => getSavedState().quantity);
  /** While editing an option's base or price, hold the raw string so user can type freely (e.g. ".10"). */
  const [editingOptionField, setEditingOptionField] = useState<{
    id: string;
    field: 'base' | 'price';
    value: string;
  } | null>(null);

  useEffect(() => {
    const state = {
      materials,
      selectedMaterialId,
      sizes,
      selectedSizeId,
      options,
      quantity,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota or other storage errors
    }
  }, [materials, selectedMaterialId, sizes, selectedSizeId, options, quantity]);

  const selectedMaterial = materials.find((m) => m.id === selectedMaterialId) ?? materials[0];
  const selectedSize = sizes.find((s) => s.id === selectedSizeId) ?? sizes[0];
  const materialNum = selectedMaterial ? Number(selectedMaterial.price) || 0 : 0;
  const parentSheetNum: SizeInput = useMemo(
    () => ({
      width: selectedMaterial ? Number(selectedMaterial.parentSheetWidth) || 0 : 0,
      length: selectedMaterial ? Number(selectedMaterial.parentSheetLength) || 0 : 0,
    }),
    [selectedMaterial]
  );
  const sizeNum: SizeInput = useMemo(
    () => ({
      width: selectedSize ? Number(selectedSize.width) || 0 : 0,
      length: selectedSize ? Number(selectedSize.length) || 0 : 0,
    }),
    [selectedSize]
  );
  const quantityNum = Math.max(0, Math.floor(Number(quantity))) || 1;

  const priceResult = useMemo(
    () =>
      computeConfiguratorPrice(
        materialNum,
        parentSheetNum,
        sizeNum,
        options,
        quantityNum
      ),
    [materialNum, parentSheetNum, sizeNum, options, quantityNum]
  );

  const addMaterial = useCallback(() => setMaterials((prev) => [...prev, newMaterial()]), []);
  const removeMaterial = useCallback((id: string) => {
    setMaterials((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((m) => m.id !== id);
      if (selectedMaterialId === id) setSelectedMaterialId(next[0]?.id ?? '');
      return next;
    });
  }, [selectedMaterialId]);
  const updateMaterial = useCallback((id: string, patch: Partial<Omit<MaterialEntry, 'id'>>) => {
    setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const addSize = useCallback(() => setSizes((prev) => [...prev, newSize()]), []);
  const removeSize = useCallback((id: string) => {
    setSizes((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((s) => s.id !== id);
      if (selectedSizeId === id) setSelectedSizeId(next[0]?.id ?? '');
      return next;
    });
  }, [selectedSizeId]);
  const updateSize = useCallback((id: string, patch: Partial<Omit<SizeEntry, 'id'>>) => {
    setSizes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const addMultiplierOption = useCallback(() => {
    setOptions((prev) => [...prev, newMultiplierOption()]);
  }, []);
  const addAdditionOption = useCallback(() => {
    setOptions((prev) => [...prev, newAdditionOption()]);
  }, []);

  const removeOption = useCallback((id: string) => {
    setOptions((prev) => (prev.length > 1 ? prev.filter((o) => o.id !== id) : prev));
  }, []);

  const updateOption = useCallback(
    (id: string, patch: Partial<Pick<ConfiguratorOption, 'name' | 'selected'> & { base?: number; price?: number; incrementQty?: number; multiplier?: number }>) => {
      setOptions((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...patch } : o))
      );
    },
    []
  );

  const commitEditingField = useCallback(() => {
    if (!editingOptionField) return;
    const { id, field, value } = editingOptionField;
    const str = value.trim();
    const n = str === '' ? 0 : Number(str);
    const rounded = Number.isNaN(n) ? 0 : Math.round(n * 100) / 100;
    updateOption(id, field === 'base' ? { base: rounded } : { price: rounded });
    setEditingOptionField(null);
  }, [editingOptionField, updateOption]);

  return (
    <div className="configurator-root">
    <div className="config-grid">
      <div className="config-column">
        <h3 className="config-column-title">Material</h3>
        <div className="config-list">
          {materials.map((mat) => (
            <div key={mat.id} className="config-list-row">
              <input
                type="radio"
                name="material"
                checked={selectedMaterialId === mat.id}
                onChange={() => setSelectedMaterialId(mat.id)}
                className="config-radio"
                aria-label="Select material"
              />
              <div className="config-list-fields">
                <div className="money-input-wrap">
                  <span className="money-prefix">$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={mat.price}
                    onChange={(e) => updateMaterial(mat.id, { price: e.target.value.replace(/[^0-9.]/g, '') })}
                    onBlur={() => updateMaterial(mat.id, { price: formatCurrencyInputVal(mat.price) })}
                    className="config-input"
                  />
                </div>
                <div className="config-size-row">
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    placeholder="W"
                    value={mat.parentSheetWidth}
                    onChange={(e) => updateMaterial(mat.id, { parentSheetWidth: e.target.value })}
                    className="config-input"
                  />
                  <span className="config-size-sep">×</span>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    placeholder="L"
                    value={mat.parentSheetLength}
                    onChange={(e) => updateMaterial(mat.id, { parentSheetLength: e.target.value })}
                    className="config-input"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeMaterial(mat.id)}
                className="config-option-remove"
                aria-label="Remove material"
              >
                −
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addMaterial} className="config-add-option">
          + Add material
        </button>
      </div>

      <div className="config-column">
        <h3 className="config-column-title">Size</h3>
        <div className="config-list">
          {sizes.map((sz) => (
            <div key={sz.id} className="config-list-row">
              <input
                type="radio"
                name="size"
                checked={selectedSizeId === sz.id}
                onChange={() => setSelectedSizeId(sz.id)}
                className="config-radio"
                aria-label="Select size"
              />
              <div className="config-size-row config-list-fields">
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  placeholder="Width"
                  value={sz.width}
                  onChange={(e) => updateSize(sz.id, { width: e.target.value })}
                  className="config-input"
                />
                <span className="config-size-sep">×</span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  placeholder="Length"
                  value={sz.length}
                  onChange={(e) => updateSize(sz.id, { length: e.target.value })}
                  className="config-input"
                />
              </div>
              <button
                type="button"
                onClick={() => removeSize(sz.id)}
                className="config-option-remove"
                aria-label="Remove size"
              >
                −
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addSize} className="config-add-option">
          + Add size
        </button>
      </div>

      <div className="config-column">
        <h3 className="config-column-title">Options</h3>

        <h4 className="config-options-section-title">Price multipliers (×)</h4>
        <div className="config-options-list">
          {options.filter((o): o is ConfiguratorOptionMultiplier => o.type === 'multiplier').map((opt) => (
            <div key={opt.id} className="config-option-row">
              <input
                type="checkbox"
                checked={opt.selected}
                onChange={(e) => updateOption(opt.id, { selected: e.target.checked })}
                className="config-option-checkbox"
                aria-label="Include in total"
              />
              <input
                type="text"
                placeholder="Name"
                value={opt.name}
                onChange={(e) => updateOption(opt.id, { name: e.target.value })}
                className="config-input config-option-name"
              />
              <span className="config-option-per-label">×</span>
              <input
                type="number"
                min={0}
                step={0.1}
                placeholder="1"
                value={opt.multiplier === 1 ? '' : opt.multiplier}
                onChange={(e) =>
                  updateOption(opt.id, { multiplier: Math.max(0, Number(e.target.value) || 1) })
                }
                className="config-input config-option-multiplier"
              />
              <button
                type="button"
                onClick={() => removeOption(opt.id)}
                className="config-option-remove"
                aria-label="Remove option"
              >
                −
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addMultiplierOption} className="config-add-option">
          + Add multiplier
        </button>

        <h4 className="config-options-section-title">Add-on options ($)</h4>
        <div className="config-options-list">
          {options.filter((o): o is ConfiguratorOptionAddition => o.type === 'addition').map((opt) => (
            <div key={opt.id} className="config-option-row">
              <input
                type="checkbox"
                checked={opt.selected}
                onChange={(e) => updateOption(opt.id, { selected: e.target.checked })}
                className="config-option-checkbox"
                aria-label="Include in total"
              />
              <input
                type="text"
                placeholder="Name"
                value={opt.name}
                onChange={(e) => updateOption(opt.id, { name: e.target.value })}
                className="config-input config-option-name"
              />
              <div className="money-input-wrap config-option-base">
                <span className="money-prefix">$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={
                    editingOptionField?.id === opt.id && editingOptionField?.field === 'base'
                      ? editingOptionField.value
                      : opt.base === 0
                        ? ''
                        : toTwoDecimals(opt.base)
                  }
                  onFocus={() => {
                    if (editingOptionField && (editingOptionField.id !== opt.id || editingOptionField.field !== 'base'))
                      commitEditingField();
                    setEditingOptionField({
                      id: opt.id,
                      field: 'base',
                      value: opt.base === 0 ? '' : toTwoDecimals(opt.base),
                    });
                  }}
                  onChange={(e) => {
                    if (editingOptionField?.id === opt.id && editingOptionField?.field === 'base')
                      setEditingOptionField({ ...editingOptionField, value: sanitizeCurrencyInput(e.target.value) });
                  }}
                  onBlur={() => {
                    if (editingOptionField?.id === opt.id && editingOptionField?.field === 'base')
                      commitEditingField();
                  }}
                  className="config-input"
                  title="Startup / once per order"
                />
              </div>
              <span className="config-option-plus">+</span>
              <div className="money-input-wrap config-option-price">
                <span className="money-prefix">$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={
                    editingOptionField?.id === opt.id && editingOptionField?.field === 'price'
                      ? editingOptionField.value
                      : opt.price === 0
                        ? ''
                        : toTwoDecimals(opt.price)
                  }
                  onFocus={() => {
                    if (editingOptionField && (editingOptionField.id !== opt.id || editingOptionField.field !== 'price'))
                      commitEditingField();
                    setEditingOptionField({
                      id: opt.id,
                      field: 'price',
                      value: opt.price === 0 ? '' : toTwoDecimals(opt.price),
                    });
                  }}
                  onChange={(e) => {
                    if (editingOptionField?.id === opt.id && editingOptionField?.field === 'price')
                      setEditingOptionField({ ...editingOptionField, value: sanitizeCurrencyInput(e.target.value) });
                  }}
                  onBlur={() => {
                    if (editingOptionField?.id === opt.id && editingOptionField?.field === 'price')
                      commitEditingField();
                  }}
                  className="config-input"
                  title="Increment price (× floor(qty / increment qty))"
                />
              </div>
              <span className="config-option-per-label">per</span>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="1"
                value={opt.incrementQty === 1 ? '' : opt.incrementQty}
                onChange={(e) =>
                  updateOption(opt.id, {
                    incrementQty: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  })
                }
                className="config-input config-option-increment-qty"
              />
              <span className="config-option-per-label">qty</span>
              <button
                type="button"
                onClick={() => removeOption(opt.id)}
                className="config-option-remove"
                aria-label="Remove option"
              >
                −
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addAdditionOption} className="config-add-option">
          + Add add-on
        </button>
      </div>

      <div className="config-column">
        <h3 className="config-column-title">Quantity</h3>
        <input
          type="number"
          min={1}
          step={1}
          placeholder="1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="config-input"
          aria-label="Quantity"
        />
      </div>

      <div className="config-column config-column-price">
        <h3 className="config-column-title">Pricing / Total</h3>
        <div className="price">{formatCurrency(priceResult.total)}</div>
        <div className="breakdown">
          {priceResult.breakdown.map((b, i) => (
            <div key={i}>
              {b.label}: {b.amount !== 0 ? formatCurrency(b.amount) : '—'}
            </div>
          ))}
        </div>
      </div>
    </div>

      <div className="formula-bar-wrap">
        <footer className="formula-bar">
        <p className="formula-sigma-note">
          <strong>Σ (Sigma)</strong> = sum of add-on options. Multipliers (×) apply first to material total; then add-ons are added.
        </p>
        <p className="formula-generic">
          Total = (Material ÷ Fits) × Qty × (multipliers) + Σ [ Base + (Price × floor(Qty ÷ IncQty)) ]
        </p>
        <div className="formula-preview">
          <div className="formula-preview-row formula-preview-material">
            <span className="formula-preview-label">Material:</span>
            <span className="formula-preview-equation">
              {formatCurrency(materialNum)} ÷ {priceResult.fits ?? 1} × {quantityNum} = {formatCurrency(Math.round((materialNum / (priceResult.fits ?? 1)) * quantityNum * 100) / 100)}
            </span>
          </div>
          {options.filter((o): o is ConfiguratorOptionMultiplier => o.type === 'multiplier' && o.selected).map((opt) => (
            <div key={opt.id} className="formula-preview-row">
              <span className="formula-preview-label">{opt.name.trim() || 'Multiplier'}:</span>
              <span className="formula-preview-equation">×{opt.multiplier}</span>
            </div>
          ))}
          {options.filter((o): o is ConfiguratorOptionAddition => o.type === 'addition' && o.selected).map((opt, idx) => {
            const incQty = Math.max(1, Math.floor(opt.incrementQty || 1));
            const floorPart = Math.floor(quantityNum / incQty);
            const optCost = Math.round((opt.base + opt.price * floorPart) * 100) / 100;
            return (
              <div key={opt.id} className="formula-preview-row">
                <span className="formula-preview-label">{opt.name.trim() || `Add-on ${idx + 1}`}:</span>
                <span className="formula-preview-equation">
                  {formatCurrency(opt.base)} + ({formatCurrency(opt.price)} × floor({quantityNum} ÷ {incQty})) = {formatCurrency(optCost)}
                </span>
              </div>
            );
          })}
          <div className="formula-preview-row formula-preview-total">
            <span className="formula-preview-label">Total:</span>
            <span className="formula-preview-equation">{formatCurrency(priceResult.total)}</span>
          </div>
        </div>
        </footer>
      </div>
    </div>
  );
}
