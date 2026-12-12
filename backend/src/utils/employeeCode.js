export async function generateNextEmployeeCode(prismaClient) {
  const lastEmployee = await prismaClient.employee.findFirst({
    where: {
      employeeCode: {
        startsWith: 'EMP-',
      },
    },
    orderBy: {
      employeeCode: 'desc',
    },
    select: {
      employeeCode: true,
    },
  });

  if (!lastEmployee) {
    return 'EMP-0001';
  }

  const numericPart = Number.parseInt(lastEmployee.employeeCode.replace('EMP-', ''), 10);
  const nextNumber = Number.isNaN(numericPart) ? 1 : numericPart + 1;
  return `EMP-${String(nextNumber).padStart(4, '0')}`;
}
