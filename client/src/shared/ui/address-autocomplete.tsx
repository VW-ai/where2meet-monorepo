'use client';

import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { MapPin, Locate } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { PlacePrediction } from '@/shared/lib/google-maps/places-autocomplete';
import { searchPlaceSuggestions } from '@/shared/lib/map-provider';
import type { MapProvider } from '@/shared/types/map';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { CatLoader } from '@/components/cat/cat-loader';

/** How an address search came back: how many suggestions it found, or that it failed */
export type AddressLookup = { count: number } | { failed: true };

const messages = defineMessages({
  en: {
    placeholder: 'Enter address...',
    locate: 'Use my current location',
    noResults: 'No addresses found',
  },
  zh: {
    placeholder: '输入地址…',
    locate: '使用我的当前位置',
    noResults: '没有找到地址',
  },
});

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (prediction: PlacePrediction) => void;
  onLocate?: () => void;
  isLocating?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  invalid?: boolean;
  /** Where suggestions come from; the meeting's map provider */
  provider?: MapProvider;
  onLookup?: (result: AddressLookup) => void;
}

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  onLocate,
  isLocating = false,
  placeholder,
  className,
  disabled = false,
  id,
  invalid = false,
  provider = 'google',
  onLookup,
}: AddressAutocompleteProps) {
  const t = useMessages(messages);
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Value that came from picking a suggestion (or was prefilled) - no need to search it again
  const settledValueRef = useRef(value);
  const listboxId = `${id ?? 'address'}-suggestions`;
  // Read through a ref so a new callback each render doesn't restart the debounced search.
  const onLookupRef = useRef(onLookup);
  onLookupRef.current = onLookup;
  // Only searches for what the visitor typed are reported, not a prefill or a located address.
  const typedRef = useRef(false);

  // Debounced search
  useEffect(() => {
    if (!value || value.length < 2 || value === settledValueRef.current) {
      setPredictions([]);
      setIsOpen(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsLoading(true);
      try {
        const results = await searchPlaceSuggestions(provider, value);
        setPredictions(results);
        if (typedRef.current) onLookupRef.current?.({ count: results.length });
        // Only pop the list open while the user is still in the field
        setIsOpen(results.length > 0 && document.activeElement === inputRef.current);
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Error fetching autocomplete results:', error);
        setPredictions([]);
        if (typedRef.current) onLookupRef.current?.({ failed: true });
      } finally {
        setIsLoading(false);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [value, provider]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || predictions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < predictions.length - 1 ? prev + 1 : prev));
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;

      case 'Enter':
        e.preventDefault();
        // Enter with nothing highlighted takes the top suggestion
        handleSelect(predictions[selectedIndex >= 0 ? selectedIndex : 0]);
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSelectedIndex(-1);
        break;

      default:
        break;
    }
  };

  const handleSelect = (prediction: PlacePrediction) => {
    typedRef.current = false;
    settledValueRef.current = prediction.full_address;
    onChange(prediction.full_address);
    onSelect(prediction);
    setIsOpen(false);
    setSelectedIndex(-1);
    // Keep focus here so a second Enter submits the surrounding form
    inputRef.current?.focus();
  };

  const handleInputChange = (newValue: string) => {
    typedRef.current = true;
    onChange(newValue);
    setSelectedIndex(-1);
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      {/* Input Field */}
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={
            isOpen && selectedIndex >= 0 ? `${listboxId}-${selectedIndex}` : undefined
          }
          aria-invalid={invalid || undefined}
          autoComplete="off"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (predictions.length > 0) {
              setIsOpen(true);
            }
          }}
          placeholder={placeholder ?? t.placeholder}
          disabled={disabled}
          className={cn(
            'w-full px-4 py-2.5 pl-10 text-sm',
            onLocate ? 'pr-12' : 'pr-4',
            'bg-white/80 backdrop-blur-sm rounded-xl shadow-md',
            'focus:outline-none focus:shadow-lg focus:ring-2 focus:ring-coral-500/20',
            'transition-all duration-200',
            'placeholder:text-muted-foreground',
            disabled && 'opacity-50 cursor-not-allowed',
            className
          )}
        />

        {/* MapPin Icon */}
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

        {/* Loading Spinner or Locate Button */}
        {isLoading || isLocating ? (
          <CatLoader size={16} className="absolute right-3 top-1/2 -translate-y-1/2" />
        ) : (
          onLocate && (
            <button
              type="button"
              onClick={onLocate}
              disabled={disabled}
              className={cn(
                'absolute right-2 top-1/2 -translate-y-1/2',
                'p-2 rounded-lg',
                'text-muted-foreground hover:text-coral-500 hover:bg-coral-50',
                'transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-coral-500/20',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
              aria-label={t.locate}
              title={t.locate}
            >
              <Locate className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Dropdown Suggestions */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white/95 backdrop-blur-md rounded-xl shadow-xl max-h-60 overflow-y-auto">
          {predictions.length > 0 ? (
            <ul id={listboxId} role="listbox" className="ph-mask py-2">
              {predictions.map((prediction, index) => (
                <li
                  key={prediction.place_id}
                  id={`${listboxId}-${index}`}
                  role="option"
                  aria-selected={selectedIndex === index}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => handleSelect(prediction)}
                    className={cn(
                      'w-full px-4 py-2.5 text-left flex items-start gap-3',
                      'hover:bg-coral-50 transition-colors',
                      selectedIndex === index && 'bg-coral-100',
                      'focus:outline-none focus:bg-coral-50'
                    )}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {prediction.main_text}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {prediction.secondary_text}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-4 px-4 text-center text-sm text-muted-foreground">{t.noResults}</div>
          )}
        </div>
      )}
    </div>
  );
}
