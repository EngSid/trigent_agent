export function getCurrentDate(): Date {
    return new Date();
}

  
export const currentDateISOString: string = getCurrentDate().toISOString().slice(0, 19).replace('T', ' ');