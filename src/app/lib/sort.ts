type HasName = { name: string };

/**
 * Sorts modules by the number in their name.
 */
export function moduleSort<T extends HasName>(modules: T[]): T[] {
    return [...modules].sort((a, b) => {
        const numA = parseInt(a.name.match(/Module (\d+)/)?.[1] ?? "0", 10);
        const numB = parseInt(b.name.match(/Module (\d+)/)?.[1] ?? "0", 10);
        return numA - numB;
    });
}
