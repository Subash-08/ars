export type DirectoryVehicle = { name: string; phone: string; address: string; email: string; model: string; reg: string; vin: string; sale: string };
let customers: DirectoryVehicle[] = [{ name: "Arun Kumar", phone: "9000000012", address: "Salem", email: "", model: "E-Luna X3 Pro", reg: "", vin: "DEMO-ELUNA-0008", sale: "2026-12-29" }];
export function updateCustomerDirectory(values: DirectoryVehicle[]) { customers = values; }
export function getCustomerDirectory() { return customers; }
