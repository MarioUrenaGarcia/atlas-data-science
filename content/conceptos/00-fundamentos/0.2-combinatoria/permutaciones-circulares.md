---
id: permutaciones-circulares
titulo: Permutaciones circulares
titulo_en: Circular permutations
alias:
  - acomodos en una mesa redonda
  - permutaciones en círculo
  - collares
modulo: 0
submodulo: '0.2'
orden: 6
nivel: basico
prerrequisitos:
  - permutaciones
relaciones:
  - tipo: relacionado
    id: relaciones-y-relaciones-de-equivalencia
etiquetas:
  - conteo
  - simetría
  - rotaciones
  - clases de equivalencia
resumen: >
  Al acomodar n objetos distintos en un círculo, dos acomodos que difieren por un giro se consideran
  iguales, por lo que hay (n - 1)! acomodos; si además los reflejos son iguales, hay (n - 1)!/2.
formula: '\frac{n!}{n} = (n-1)!'
visualizacion:
  componente: CombinatoricsBoard
  parametros:
    modo: circular
    personas: [Ana, Beto, Caro, Dani, Eli]
referencias:
  - clave: ross-probabilidad
    capitulo: '1'
publicado: true
---

## Intuición

Cinco amigos cenan en una mesa redonda. Lo que importa es quién queda a la derecha y a la izquierda de cada quien, no en qué silla concreta se sienta cada uno: si todos se recorren un lugar hacia la derecha, las vecindades no cambian y el acomodo es el mismo.

Si las sillas estuvieran en fila, habría $5! = 120$ órdenes. En la mesa redonda, cada acomodo corresponde a 5 órdenes en fila, uno por cada silla en la que puede empezar la lectura alrededor de la mesa. Por eso hay $120 / 5 = 24$ acomodos distintos. Otra forma de verlo: se fija a una persona en cualquier silla, lo que elimina los giros, y las otras cuatro se ordenan de $4! = 24$ maneras a partir de ella.

Si además se considera igual un acomodo y su reflejo, como ocurre con las cuentas de un collar que se puede voltear, cada clase reúne el doble de órdenes y el número se reduce a la mitad.

## Definición

Dos ordenamientos $(a_1, \dots, a_n)$ y $(b_1, \dots, b_n)$ de $n$ objetos distintos son **equivalentes por rotación** si existe $r$ con $b_i = a_{i + r}$ para todo $i$, con índices tomados módulo $n$. Una **permutación circular** es una clase de equivalencia de esta relación.

:::teorema
Para $n \ge 1$ hay $(n-1)!$ permutaciones circulares de $n$ objetos distintos. Si además se identifican los reflejos, para $n \ge 3$ hay $\frac{(n-1)!}{2}$.
:::

:::demostracion
Cada clase contiene exactamente $n$ ordenamientos en fila, los $n$ giros de uno de ellos, que son distintos entre sí porque los objetos son distintos. Por lo tanto el número de clases es $n!/n = (n-1)!$. Para $n \ge 3$, el reflejo de un acomodo no es ninguno de sus giros, así que al identificar reflejos cada clase tiene $2n$ ordenamientos.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de objetos distintos que se sientan en círculo.
- $(a_1, \dots, a_n)$: un orden leído alrededor del círculo.
- $r$: desplazamiento de un giro; los índices se toman módulo $n$.
- $n!$: órdenes en fila; $(n-1)!$: acomodos distintos salvo giros.
:::

## Cómo usar la visualización

La mesa muestra el acomodo actual. La reproducción recorre todos los órdenes en fila y deposita cada uno en la tarjeta de su acomodo circular; cada tarjeta nombra el acomodo leído a partir de la primera persona y tiene un medidor con una celda por giro. El control cambia el número de personas.

Con 4 personas hay 24 órdenes y 6 tarjetas de 4 celdas. Al activar "Considerar iguales los reflejos", las tarjetas se reducen a 3 y cada una necesita 8 órdenes para llenarse. Con 3 personas y reflejos queda una sola tarjeta: los 6 órdenes en fila forman 2 acomodos circulares, y cada uno es el reflejo del otro.

## Ejemplo

Una ronda de negociación reúne a 7 representantes de países distintos en una mesa redonda.

1. Los acomodos distintos, salvo giros, son $(7 - 1)! = 720$.
2. Si dos representantes que no se llevan bien no deben sentarse juntos, se cuentan primero los acomodos en que sí quedan juntos: se pegan como un bloque, se acomodan 6 unidades en círculo, $(6-1)! = 120$, y el bloque tiene 2 órdenes internos: $240$.
3. Por complemento, hay $720 - 240 = 480$ acomodos en que quedan separados.

:::figura[El ejemplo con 6 representantes, el máximo que se dibuja: 720 órdenes en fila se agrupan en $5! = 120$ acomodos alrededor de la mesa, cada uno con 6 giros.]{componente="CombinatoricsBoard"}
```yaml
modo: circular
personas: [Arg, Bra, Chi, Mex, Per, Uru]
n: 6
```
:::

:::figura[Los conteos del ejemplo con 7 representantes. Fijar a uno elimina los giros y deja $6! = 720$ acomodos; para la pareja que se sienta junta se acomodan 6 unidades en círculo, $5! = 120$, por los 2 órdenes dentro de la pareja.]{componente="CombinatoricsBoard"}
```yaml
modo: casillas
escenarios:
  - nombre: Todos los acomodos
    casillas:
      - etiqueta: fijo
        opciones: 1
      - etiqueta: asiento 2
        opciones: 6
      - etiqueta: asiento 3
        opciones: 5
      - etiqueta: asiento 4
        opciones: 4
      - etiqueta: asiento 5
        opciones: 3
      - etiqueta: asiento 6
        opciones: 2
      - etiqueta: asiento 7
        opciones: 1
  - nombre: Pareja junta
    casillas:
      - etiqueta: fijo
        opciones: 1
      - etiqueta: lugar 2
        opciones: 5
      - etiqueta: lugar 3
        opciones: 4
      - etiqueta: lugar 4
        opciones: 3
      - etiqueta: lugar 5
        opciones: 2
      - etiqueta: lugar 6
        opciones: 1
      - etiqueta: orden en la pareja
        opciones: 2
```
:::

## Propiedades

- **Fijar un elemento** elimina la simetría de rotación: las permutaciones circulares de $n$ objetos corresponden a las permutaciones lineales de los otros $n - 1$ a partir de él.
- **Collares y pulseras:** si además se permite voltear, el conteo se divide entre $2n$ en lugar de $n$.

:::figura[Cuatro cuentas de colores distintos en un collar: los 24 órdenes en fila forman 6 acomodos salvo giros y, al activar los reflejos, 3 collares, cada uno con $2 \cdot 4 = 8$ órdenes.]{componente="CombinatoricsBoard"}
```yaml
modo: circular
personas: [roja, azul, verde, negra]
```
:::
- **Objetos repetidos:** cuando hay objetos idénticos, las clases dejan de tener todas el mismo tamaño y la fórmula $n!/n$ ya no es válida; se requiere contar órbitas con más cuidado.
- Es un ejemplo del principio general: si cada objeto se contó exactamente $m$ veces, se divide entre $m$.

## Errores comunes

- **Aplicar $(n-1)!$ cuando las sillas están numeradas.** Si cada lugar tiene un nombre, los giros sí producen acomodos distintos y hay $n!$.

:::figura[Cinco personas en una mesa redonda. Si las sillas tienen número, cada persona elige silla y hay $5! = 120$ acomodos; si no lo tienen, se fija a una persona y los demás se ordenan a partir de ella: $4! = 24$.]{componente="CombinatoricsBoard"}
```yaml
modo: casillas
escenarios:
  - nombre: Sillas numeradas
    casillas:
      - etiqueta: silla 1
        opciones: 5
      - etiqueta: silla 2
        opciones: 4
      - etiqueta: silla 3
        opciones: 3
      - etiqueta: silla 4
        opciones: 2
      - etiqueta: silla 5
        opciones: 1
  - nombre: Sillas sin número
    casillas:
      - etiqueta: fija
        opciones: 1
      - etiqueta: a su derecha
        opciones: 4
      - etiqueta: siguiente
        opciones: 3
      - etiqueta: siguiente
        opciones: 2
      - etiqueta: última
        opciones: 1
```
:::
- **Dividir entre 2 sin justificación.** Solo corresponde si el reflejo realmente se considera el mismo acomodo, como en un collar; en una mesa con izquierda y derecha distinguibles, no.
- **Usar la fórmula con objetos idénticos.** Con cuentas repetidas, algunos acomodos coinciden con sus propios giros y el cociente deja de ser exacto.

## Conexiones

Las permutaciones circulares son clases de [[permutaciones]] bajo la [[relaciones-y-relaciones-de-equivalencia|relación de equivalencia]] "difieren por un giro". Comparten la idea de dividir entre el tamaño de las clases con las [[permutaciones-con-repeticion]] y las [[combinaciones]]. El conteo con simetrías más generales se estudia con el lema de Burnside en teoría de grupos.

## Formulario

:::formula[Permutaciones circulares]
$$
\frac{n!}{n} = (n-1)!
$$

- $n!$: órdenes en fila.
- $n$: giros de cada acomodo, que se consideran iguales.
:::

:::formula[Con reflejos iguales]
$$
\frac{(n-1)!}{2} \quad (n \ge 3)
$$

- El $2$ identifica cada acomodo con su reflejo, como en un collar.
:::

:::formula[Pareja que se sienta junta]
$$
(n-2)! \cdot 2
$$

- $n - 1$: unidades en círculo (la pareja cuenta como una), con $(n - 2)!$ acomodos.
- $2$: órdenes dentro de la pareja.
:::
