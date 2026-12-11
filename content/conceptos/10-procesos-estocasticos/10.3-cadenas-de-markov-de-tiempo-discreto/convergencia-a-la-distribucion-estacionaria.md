---
id: convergencia-a-la-distribucion-estacionaria
titulo: Convergencia a la distribución estacionaria
titulo_en: Convergence to the stationary distribution
alias:
  - teorema de convergencia de cadenas de Markov
  - distribución límite
  - teorema de Perron-Frobenius para cadenas
modulo: 10
submodulo: '10.3'
orden: 17
nivel: intermedio
prerrequisitos:
  - distribucion-estacionaria
  - periodicidad
etiquetas:
  - cadenas de Markov
  - convergencia
  - variación total
  - segundo valor propio
resumen: >
  Si una cadena finita es irreducible y aperiódica, la ley de Xₙ converge a la distribución
  estacionaria desde cualquier inicio, a velocidad geométrica dada por el segundo valor propio.
formula: '\lim_{n \to \infty} p_{ij}^{(n)} = \pi_j, \qquad \max_i \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV} \le C\,\rho^n'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: convergencia
    estados:
      - Satisfecho
      - Neutral
      - Molesto
    matriz:
      - [0.6, 0.3, 0.1]
      - [0.3, 0.4, 0.3]
      - [0.2, 0.4, 0.4]
    nombre: Cadena aperiódica
    cadenas:
      - nombre: Cadena periódica
        matriz:
          - [0, 1, 0]
          - [0, 0, 1]
          - [1, 0, 0]
    pasos: 30
referencias:
  - clave: norris
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una empresa de servicios clasifica cada mes a sus clientes como satisfechos, neutrales o molestos. Un cliente que empezó molesto y uno que empezó satisfecho tienen, al principio, futuros muy distintos. Pero después de varios meses su historia inicial ya casi no importa: la probabilidad de que cualquiera de los dos esté satisfecho dentro de un año es prácticamente la misma.

Esa pérdida de memoria del punto de partida es la convergencia a la distribución estacionaria. En términos de la matriz de transición, todos los renglones de $\mathbf{P}^n$ se vuelven iguales entre sí e iguales a $\boldsymbol{\pi}$.

Hacen falta dos condiciones. La cadena debe ser irreducible, para que no haya partes de las que no se sale y que conserven la memoria del inicio. Y debe ser aperiódica, para que no haya un ritmo rígido que la haga alternar para siempre. Cuando se cumplen, la convergencia no solo ocurre sino que es rápida: la distancia a $\boldsymbol{\pi}$ se reduce en un factor fijo en cada paso, y ese factor es el módulo del segundo valor propio de la matriz.

## Definición

:::teorema[Teorema de convergencia]
Sea $\mathbf{P}$ la matriz de una cadena finita, irreducible y aperiódica, con distribución estacionaria $\boldsymbol{\pi}$. Entonces para todos $i, j$
$$
\lim_{n \to \infty} p_{ij}^{(n)} = \pi_j,
$$
y para cualquier distribución inicial $\boldsymbol{\mu}_0$, $\boldsymbol{\mu}_0\mathbf{P}^n \to \boldsymbol{\pi}$. Además existen $C > 0$ y $\rho < 1$ tales que
$$
d(n) = \max_i \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV} \le C\rho^n,
$$
y se puede tomar cualquier $\rho$ mayor que $|\lambda_2|$, el mayor módulo de los valores propios distintos de 1.
:::

La distancia de variación total entre dos distribuciones es $\|\boldsymbol{\mu} - \boldsymbol{\nu}\|_{TV} = \tfrac12\sum_j |\mu_j - \nu_j|$.

:::nota[Qué significa cada símbolo]
- $\mathbf{P}$: matriz de transición; $\mathbf{P}^n$ su potencia $n$.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $\pi_j$, $\boldsymbol{\pi}$: distribución estacionaria.
- $\boldsymbol{\mu}_0$: distribución inicial.
- $\mathbf{P}^n(i,\cdot)$: renglón $i$ de $\mathbf{P}^n$, la ley de $X_n$ partiendo de $i$.
- $\|\cdot\|_{TV}$: distancia de variación total.
- $d(n)$: distancia del peor estado inicial.
- $C$, $\rho$: constantes de la cota geométrica.
- $\lambda_2$: valor propio de mayor módulo después del 1.
:::

## Cómo usar la visualización

Las barras horizontales son los renglones de $\mathbf{P}^n$: cada una es la ley de $X_n$ partiendo de un estado. Debajo está $\boldsymbol{\pi}$. Conforme $n$ crece, las barras se igualan. La gráfica inferior muestra $d(n)$ en escala logarítmica junto con la tasa $|\lambda_2|^n$: en esa escala, la convergencia geométrica es una recta.

El selector cambia a una cadena periódica sobre los mismos estados.

Experimentos sugeridos:

- Observa que en pocos pasos los tres renglones coinciden con $\boldsymbol{\pi}$ y que la curva de $d(n)$ es casi paralela a la tasa $|\lambda_2|^n$.
- Cambia a la cadena periódica y observa que los renglones rotan sin igualarse: $d(n)$ se queda constante.

## Ejemplo

Una máquina funciona o está en falla; falla con probabilidad $a = 0.1$ y se repara con probabilidad $b = 0.3$ cada día.

1. La distribución estacionaria es $\boldsymbol{\pi} = (b/(a+b),\ a/(a+b)) = (0.75,\ 0.25)$.
2. Para dos estados, $\lambda_2 = 1 - a - b = 0.6$ y $p_{11}^{(n)} = 0.75 + 0.25 \cdot 0.6^n$.
3. Partiendo de "funciona": tras 1 día, $0.9$; tras 5 días, $0.75 + 0.25 \cdot 0.078 = 0.769$; tras 10 días, $0.7515$.
4. Partiendo de "falla": $p_{21}^{(n)} = 0.75 - 0.75 \cdot 0.6^n$; tras 10 días, $0.7455$.
5. La diferencia entre ambos inicios es $0.6^{10} = 0.006$: en diez días el estado inicial casi se olvidó.

:::figura[El ejemplo de la máquina: los dos renglones de Pⁿ se acercan a (0.75, 0.25) y la distancia decae como 0.6ⁿ.]{componente="MarkovAnalysis"}
```yaml
modo: convergencia
estados:
  - Funciona
  - Falla
matriz:
  - [0.9, 0.1]
  - [0.3, 0.7]
pasos: 20
```
:::

## Propiedades

- **Renglones iguales en el límite.** $\mathbf{P}^n \to \mathbf{1}\boldsymbol{\pi}$, la matriz con todos sus renglones iguales a $\boldsymbol{\pi}$.
- **Velocidad espectral.** $d(n)$ decae como $|\lambda_2|^n$; mientras más cerca de 1 esté $|\lambda_2|$, más lenta la convergencia.
- **Monotonía.** $d(n)$ nunca aumenta con $n$.
- **Periodicidad.** Si la cadena tiene periodo $d > 1$, hay valores propios de módulo 1 distintos de 1 y $\mathbf{P}^n$ no converge.
- **Cadena perezosa.** Reemplazar $\mathbf{P}$ por $(\mathbf{I} + \mathbf{P})/2$ elimina la periodicidad sin cambiar $\boldsymbol{\pi}$.

:::figura[Propiedad de la periodicidad: en un ciclo de tres estados los renglones de Pⁿ son permutaciones y nunca se igualan.]{componente="MarkovAnalysis"}
```yaml
modo: convergencia
estados:
  - Satisfecho
  - Neutral
  - Molesto
matriz:
  - [0, 1, 0]
  - [0, 0, 1]
  - [1, 0, 0]
pasos: 12
```
:::

:::figura[Propiedad de la cadena perezosa: el mismo ciclo, con probabilidad 0.5 de quedarse en cada paso, converge a la uniforme.]{componente="MarkovAnalysis"}
```yaml
modo: convergencia
estados:
  - Satisfecho
  - Neutral
  - Molesto
matriz:
  - [0.5, 0.5, 0]
  - [0, 0.5, 0.5]
  - [0.5, 0, 0.5]
pasos: 30
```
:::

## Errores comunes

- **Olvidar la aperiodicidad.** La irreducibilidad garantiza una estacionaria única, pero no la convergencia de $\mathbf{P}^n$.
- **Confundir convergencia de la distribución con convergencia de la trayectoria.** $X_n$ no se queda quieto; lo que converge es su ley.
- **Suponer convergencia rápida siempre.** Con $|\lambda_2|$ cercano a 1, como en una cadena con estados muy persistentes, puede requerir miles de pasos.

:::figura[Error común: convergencia lenta. Con estados muy persistentes (permanencia 0.98), |λ₂| es cercano a 1 y la distancia todavía es grande tras 60 pasos.]{componente="MarkovAnalysis"}
```yaml
modo: convergencia
estados:
  - Baja
  - Media
  - Alta
matriz:
  - [0.98, 0.02, 0]
  - [0.01, 0.98, 0.01]
  - [0, 0.02, 0.98]
pasos: 60
```
:::

## Conexiones

Requiere la [[irreducibilidad]] y la ausencia de [[periodicidad]], y el límite es la [[distribucion-estacionaria]]. Se trata de [[convergencia-en-distribucion]] de $X_n$, que contrasta con la convergencia de promedios del teorema ergódico. La velocidad la controlan los [[valores-y-vectores-propios]] de $\mathbf{P}$, y el [[metodo-de-la-potencia]] explota exactamente esta convergencia.

## Formulario

:::formula[Teorema de convergencia]
$$
\lim_{n \to \infty} p_{ij}^{(n)} = \pi_j
$$

- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $\pi_j$: probabilidad estacionaria de $j$.
- $n$: número de pasos.
:::

:::formula[Distancia de variación total]
$$
\|\boldsymbol{\mu} - \boldsymbol{\nu}\|_{TV} = \frac12\sum_{j \in S}|\mu_j - \nu_j|
$$

- $\boldsymbol{\mu}$, $\boldsymbol{\nu}$: dos distribuciones sobre los estados.
- $\mu_j$, $\nu_j$: sus probabilidades en $j$.
- $S$: espacio de estados.
:::

:::formula[Cota geométrica]
$$
d(n) = \max_i \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV} \le C\rho^n
$$

- $d(n)$: distancia del peor estado inicial.
- $\mathbf{P}^n(i,\cdot)$: renglón $i$ de $\mathbf{P}^n$.
- $\boldsymbol{\pi}$: distribución estacionaria.
- $C$: constante; $\rho$: tasa, cualquier valor mayor que $|\lambda_2|$.
:::

:::formula[Dos estados]
$$
p_{11}^{(n)} = \frac{b}{a + b} + \frac{a}{a + b}\,(1 - a - b)^n
$$

- $a = p_{12}$, $b = p_{21}$: probabilidades de cambiar de estado.
- $1 - a - b = \lambda_2$: segundo valor propio.
- $n$: número de pasos.
:::
