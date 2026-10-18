---
id: matriz-fundamental
titulo: Matriz fundamental
titulo_en: Fundamental matrix
alias:
  - matriz N
  - visitas esperadas
  - (I - Q) inversa
modulo: 10
submodulo: '10.3'
orden: 14
nivel: intermedio
prerrequisitos:
  - tiempo-esperado-hasta-la-absorcion
  - matriz-identidad-y-matriz-inversa
etiquetas:
  - cadenas de Markov
  - absorción
  - matriz inversa
  - visitas esperadas
resumen: >
  En una cadena absorbente, N = (I - Q)⁻¹ = I + Q + Q² + ... Su entrada Nᵢⱼ es el número esperado de
  visitas al transitorio j partiendo de i; de ella salen B = NR y t = N1.
formula: '\mathbf{N} = (\mathbf{I} - \mathbf{Q})^{-1} = \sum_{n=0}^{\infty} \mathbf{Q}^n, \qquad N_{ij} = \mathbb{E}\Big[\sum_{n \ge 0} \mathbf{1}\{X_n = j\} \,\Big|\, X_0 = i\Big]'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: absorcion
    vista: fundamental
    estados:
      - Ensamble
      - Inspección
      - Retrabajo
      - Aprobado
      - Desecho
    matriz:
      - [0, 1, 0, 0, 0]
      - [0, 0, 0.2, 0.75, 0.05]
      - [0, 0.9, 0, 0, 0.1]
      - [0, 0, 0, 1, 0]
      - [0, 0, 0, 0, 1]
    inicial: 0
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

En una planta, cada pieza ensamblada pasa a inspección. Ahí se aprueba, se desecha o se manda a retrabajo, y la pieza retrabajada regresa a inspección. Una pieza puede dar varias vueltas entre inspección y retrabajo antes de salir. Para planear la capacidad de la estación de inspección hay que saber cuántas veces, en promedio, pasa cada pieza por ella.

La matriz fundamental responde exactamente eso: su entrada en el renglón $i$ y la columna $j$ es el número esperado de veces que la cadena pasa por el estado transitorio $j$ si empieza en $i$, antes de ser absorbida. Se obtiene sumando las probabilidades de estar en $j$ en el paso 0, en el paso 1, en el paso 2, y así sucesivamente, lo cual es la serie geométrica de matrices $\mathbf{I} + \mathbf{Q} + \mathbf{Q}^2 + \cdots$, cuya suma es $(\mathbf{I} - \mathbf{Q})^{-1}$.

Con esta sola matriz se responden las tres preguntas centrales de una cadena absorbente: cuántas visitas a cada estado, cuánto tiempo total y dónde termina.

## Definición

:::teorema[Matriz fundamental]
Sea $\mathbf{Q}$ el bloque de transitorios de una cadena absorbente. La matriz $\mathbf{I} - \mathbf{Q}$ es invertible y
$$
\mathbf{N} = (\mathbf{I} - \mathbf{Q})^{-1} = \sum_{n=0}^{\infty}\mathbf{Q}^n.
$$
Su entrada $N_{ij}$ es el número esperado de visitas al transitorio $j$ partiendo del transitorio $i$, contando el instante 0 si $j = i$:
$$
N_{ij} = \mathbb{E}\Big[\sum_{n \ge 0} \mathbf{1}\{X_n = j\} \,\Big|\, X_0 = i\Big] = \sum_{n \ge 0} (\mathbf{Q}^n)_{ij}.
$$
:::

De $\mathbf{N}$ se obtienen las probabilidades de absorción $\mathbf{B} = \mathbf{N}\mathbf{R}$ y los tiempos esperados $\mathbf{t} = \mathbf{N}\mathbf{1}$.

:::nota[Qué significa cada símbolo]
- $\mathbf{N}$: matriz fundamental, renglones y columnas indexados por los estados transitorios.
- $\mathbf{I}$: matriz identidad.
- $\mathbf{Q}$: transiciones entre transitorios; $\mathbf{Q}^n$, en $n$ pasos.
- $N_{ij}$: visitas esperadas a $j$ partiendo de $i$.
- $\mathbf{1}\{X_n = j\}$: vale 1 si la cadena está en $j$ en el instante $n$.
- $X_n$: estado en el instante $n$.
- $\mathbf{R}$: transiciones de transitorios a absorbentes.
- $\mathbf{B}$: probabilidades de absorción; $\mathbf{t}$: tiempos esperados; $\mathbf{1}$: vector de unos.
:::

## Cómo usar la visualización

Muchas corridas parten del estado inicial y se cuentan sus visitas a cada estado transitorio antes de la absorción. Las barras comparan el promedio de visitas con el renglón correspondiente de $\mathbf{N}$. Debajo se muestran $\mathbf{Q}$, $\mathbf{I} - \mathbf{Q}$ y $\mathbf{N}$, y la fórmula del encabezado presenta el renglón del estado inicial.

El selector cambia el estado inicial.

Experimentos sugeridos:

- Desde Ensamble, verifica que el número promedio de pasos por Inspección se acerca a 1.22.
- Cambia el estado inicial a Retrabajo y observa que las visitas a Retrabajo suben a 1.22 (incluida la inicial) y a Inspección bajan a 1.10.

## Ejemplo

Con los estados transitorios Ensamble, Inspección, Retrabajo:
$$
\mathbf{Q} = \begin{pmatrix} 0 & 1 & 0 \\ 0 & 0 & 0.2 \\ 0 & 0.9 & 0 \end{pmatrix}, \qquad \mathbf{R} = \begin{pmatrix} 0 & 0 \\ 0.75 & 0.05 \\ 0 & 0.1 \end{pmatrix}.
$$

1. Visitas a Inspección partiendo de Inspección: cada visita produce otra con probabilidad $0.2 \cdot 0.9 = 0.18$ (retrabajo y regreso), así que $N_{II} = 1/(1 - 0.18) = 1.2195$.
2. Visitas a Retrabajo desde Inspección: $N_{IR} = 0.2 \cdot N_{RR}$ con $N_{RR} = 1/(1 - 0.18) = 1.2195$, es decir $0.2439$.
3. Desde Ensamble se pasa siempre a Inspección: el renglón de Ensamble es $(1,\ 1.2195,\ 0.2439)$.
4. Tiempo esperado desde Ensamble: $1 + 1.2195 + 0.2439 = 2.46$ pasos.
5. Probabilidad de aprobación desde Ensamble: $1.2195 \cdot 0.75 + 0.2439 \cdot 0 = 0.915$; de desecho, $1.2195 \cdot 0.05 + 0.2439 \cdot 0.1 = 0.085$.

:::figura[El ejemplo de la planta: desde Ensamble cada pieza pasa en promedio 1.22 veces por Inspección y 0.24 veces por Retrabajo.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: fundamental
estados:
  - Ensamble
  - Inspección
  - Retrabajo
  - Aprobado
  - Desecho
matriz:
  - [0, 1, 0, 0, 0]
  - [0, 0, 0.2, 0.75, 0.05]
  - [0, 0.9, 0, 0, 0.1]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
corridas: 1500
```
:::

## Propiedades

- **Serie de Neumann.** $\mathbf{N} = \mathbf{I} + \mathbf{Q} + \mathbf{Q}^2 + \cdots$ converge porque $\mathbf{Q}^n \to \mathbf{0}$.
- **Diagonal.** $N_{jj} = 1/(1 - f_j)$, donde $f_j$ es la probabilidad de regresar a $j$ antes de la absorción.
- **Fuera de la diagonal.** $N_{ij} = h_{ij}\,N_{jj}$, donde $h_{ij}$ es la probabilidad de llegar alguna vez a $j$ desde $i$.
- **Absorción y tiempos.** $\mathbf{B} = \mathbf{N}\mathbf{R}$ y $\mathbf{t} = \mathbf{N}\mathbf{1}$.

:::figura[Propiedad de la diagonal: partiendo de Retrabajo, las visitas a Retrabajo valen 1/(1 - 0.18) = 1.22, contando la inicial.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: fundamental
estados:
  - Ensamble
  - Inspección
  - Retrabajo
  - Aprobado
  - Desecho
matriz:
  - [0, 1, 0, 0, 0]
  - [0, 0, 0.2, 0.75, 0.05]
  - [0, 0.9, 0, 0, 0.1]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 2
corridas: 1500
```
:::

:::figura[Propiedad de absorción a partir de N: en un proceso de admisión hospitalaria, las probabilidades de alta y de traslado salen de multiplicar N por R.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: probabilidades
estados:
  - Urgencias
  - Piso
  - Terapia
  - Alta
  - Traslado
matriz:
  - [0, 0.7, 0.2, 0.1, 0]
  - [0, 0.5, 0.1, 0.35, 0.05]
  - [0, 0.4, 0.4, 0, 0.2]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
corridas: 1500
```
:::

## Errores comunes

- **Invertir $\mathbf{Q}$ en lugar de $\mathbf{I} - \mathbf{Q}$.** La matriz que se invierte es la diferencia con la identidad.
- **Olvidar la visita inicial.** $N_{ii} \ge 1$ porque cuenta el instante 0.
- **Incluir los estados absorbentes.** $\mathbf{N}$ solo se define sobre transitorios; con absorbentes, $\mathbf{I} - \mathbf{P}$ no es invertible.

:::figura[Error común: olvidar la visita inicial. Partiendo de Inspección, el número esperado de pasos por Inspección es 1.22, no 0.22.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: fundamental
estados:
  - Ensamble
  - Inspección
  - Retrabajo
  - Aprobado
  - Desecho
matriz:
  - [0, 1, 0, 0, 0]
  - [0, 0, 0.2, 0.75, 0.05]
  - [0, 0.9, 0, 0, 0.1]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 1
corridas: 1500
```
:::

## Conexiones

Reúne en una matriz el [[tiempo-esperado-hasta-la-absorcion]] y las [[probabilidades-de-absorcion]]. Se calcula con la inversa estudiada en [[matriz-identidad-y-matriz-inversa]], y su expansión en serie es la [[serie-geometrica]] para matrices. Las visitas a cada estado transitorio son las de los [[estados-recurrentes-y-transitorios]].

## Formulario

:::formula[Matriz fundamental]
$$
\mathbf{N} = (\mathbf{I} - \mathbf{Q})^{-1} = \sum_{n=0}^{\infty}\mathbf{Q}^n
$$

- $\mathbf{N}$: matriz fundamental.
- $\mathbf{I}$: identidad.
- $\mathbf{Q}$: transiciones entre transitorios; $\mathbf{Q}^n$ su potencia $n$.
- $n$: número de pasos.
:::

:::formula[Visitas esperadas]
$$
N_{ij} = \sum_{n \ge 0} (\mathbf{Q}^n)_{ij}
$$

- $N_{ij}$: visitas esperadas a $j$ partiendo de $i$.
- $(\mathbf{Q}^n)_{ij}$: probabilidad de estar en $j$ en el paso $n$ sin haber sido absorbido.
:::

:::formula[Diagonal y fuera de la diagonal]
$$
N_{jj} = \frac{1}{1 - f_j}, \qquad N_{ij} = h_{ij}\,N_{jj}
$$

- $f_j$: probabilidad de regresar a $j$ antes de la absorción.
- $h_{ij}$: probabilidad de llegar alguna vez a $j$ desde $i$.
:::

:::formula[Consecuencias]
$$
\mathbf{B} = \mathbf{N}\mathbf{R}, \qquad \mathbf{t} = \mathbf{N}\mathbf{1}
$$

- $\mathbf{B}$: probabilidades de absorción.
- $\mathbf{R}$: transiciones a absorbentes.
- $\mathbf{t}$: tiempos esperados hasta la absorción.
- $\mathbf{1}$: vector de unos.
:::
