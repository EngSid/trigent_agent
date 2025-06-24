import React, { useMemo, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "../ui/command";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";

type Props<T extends string> = {
  selectedValue: T;
  onSelectedValueChange: (value: T) => void;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  items: { value: T; label: string }[];
  isLoading?: boolean;
  emptyMessage?: string;
  placeholder?: string;
};

function AutoComplete<T extends string>({
  selectedValue,
  onSelectedValueChange,
  searchValue,
  onSearchValueChange,
  items,
  isLoading,
  emptyMessage = "No items.",
  placeholder = "Search...",
}: Props<T>) {
  const [open, setOpen] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    onSearchValueChange(value);
    if (value.length >= 3) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const onSelectItem = (inputValue: string) => {
    onSelectedValueChange(inputValue as T);
    onSearchValueChange(inputValue);
    setOpen(false);
  };

  return (
    <div className="relative ">
      <div className="search-bar flex-1 mx-6">
        <div className="relative">
          <input
            onChange={handleInputChange}
            type="text"
            placeholder={placeholder}
            value={searchValue}
            className="w-full pl-10 pr-6 py-2 border border-gray-300 rounded-md"
          />
        </div>
      </div>

      {open && (
        <div className="absolute z-10 mt-1 w-full border border-gray-300 bg-white rounded-md shadow-lg">
          <Command shouldFilter={false}>
            <CommandList>
              {isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : items.length === 0 ? (
                <CommandEmpty>{emptyMessage}</CommandEmpty>
              ) : (
                <CommandGroup>
                  {items.map((item, index) => (
                    <CommandItem
                      key={index}
                      onSelect={() => onSelectItem(item.label)}
                    >
                      <span>{item.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </div>
      )}
    </div>
  );
}

export default AutoComplete;
