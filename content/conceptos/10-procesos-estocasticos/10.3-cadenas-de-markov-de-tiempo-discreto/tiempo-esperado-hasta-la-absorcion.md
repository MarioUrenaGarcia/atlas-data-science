---
id: tiempo-esperado-hasta-la-absorcion
titulo: Tiempo esperado hasta la absorción
titulo_en: Expected time to absorption
alias:
  - tiempo medio de absorción
  - vector t
  - duración esperada
modulo: 10
submodulo: '10.3'
orden: 13
nivel: intermedio
prerrequisitos:
  - probabilidades-de-absorcion
  - esperanza-matematica
etiquetas:
  - cadenas de Markov
  - absorción
  - tiempo esperado
  - análisis del primer paso
resumen: >
  El número esperado de pasos tᵢ antes de llegar a un estado absorbente partiendo de i cumple
  tᵢ = 1 + Σⱼ pᵢⱼ tⱼ sobre los transitorios; en forma matricial, t = (I - Q)⁻¹1 = N1.
formula: 't_i = 1 + \sum_{j \in T} p_{ij}\, t_j, \qquad \mathbf{t} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{1}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: absorcion
    vista: tiempos
    estados:
      - Primero
      - Segundo
      - Tercero
      - Titulado
      - Baja
    matriz:
      - [0.15, 0.75, 0, 0, 0.1]
      - [0, 0.1, 0.85, 0, 0.05]
      - [0, 0, 0.1, 0.85, 0.05]
      - [0, 0, 0, 1, 0]
      - [0, 0, 0, 0, 1]
    inicial: 0
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una carrera técnica dura tres años. Cada año, un estudiante aprueba y avanza, repite el mismo año o abandona. La dirección quiere saber cuántos años pasa en promedio un estudiante en la escuela antes de salir, ya sea titulado o dado de baja.

La respuesta usa otra vez el primer paso: todo estudiante pasa un año en el estado actual, y después le espera, en promedio, lo que corresponda al estado al que llegue. Si avanza a segundo año, le queda el tiempo medio desde segundo; si repite, vuelve a tener el de primero; si sale, ya no le queda nada. Esto da una ecuación por estado transitorio y un sistema lineal.

En forma matricial el resultado es elegante: el tiempo esperado es la suma de los renglones de la matriz fundamental, porque el número de años en la escuela es la suma de los años pasados en cada grado, y la matriz fundamental cuenta precisamente las visitas esperadas a cada uno.

## Definición

:::teorema[Tiempo esperado hasta la absorción]
Sea $D = \min\{n : X_n \text{ absorbente}\}$ y $t_i = \mathbb{E}[D \mid X_0 = i]$ para cada transitorio $i$. Entonces
$$
t_i = 1 + \sum_{j \in T} p_{ij}\, t_j,
$$
y en forma matricial
$$
\mathbf{t} = \mathbf{1} + \mathbf{Q}\mathbf{t} \quad\Longrightarrow\quad \mathbf{t} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{1} = \mathbf{N}\mathbf{1}.
$$
Además, $\operatorname{Var}(D \mid X_0 = i)$ es la entrada $i$ de $(2\mathbf{N} - \mathbf{I})\mathbf{t} - \mathbf{t}_{\text{sq}}$, donde $\mathbf{t}_{\text{sq}}$ tiene entradas $t_i^2$.
:::

:::nota[Qué significa cada símbolo]
- $D$: número de pasos hasta llegar a un estado absorbente.
- $X_n$: estado en el instante $n$.
- $t_i$: tiempo esperado hasta la absorción partiendo de $i$.
- $T$: estados transitorios.
- $p_{ij}$: probabilidad de transición entre transitorios.
- $\mathbf{t}$: vector columna de tiempos esperados.
- $\mathbf{1}$: vector columna de unos.
- $\mathbf{Q}$: bloque de transitorios de la forma canónica.
- $\mathbf{I}$: identidad; $\mathbf{N} = (\mathbf{I} - \mathbf{Q})^{-1}$: matriz fundamental.
- $\mathbf{t}_{\text{sq}}$: vector con los cuadrados de los $t_i$.
:::

## Cómo usar la visualización

Muchas corridas parten del estado inicial y se registra cuántos pasos tarda cada una en ser absorbida. El histograma de duraciones se compara con el tiempo esperado exacto, y el panel muestra el promedio observado, el exacto y la desviación estándar. La fórmula de arriba presenta el tiempo esperado como suma del renglón de la matriz fundamental.

El selector cambia el estado inicial.

Experimentos sugeridos:

- Desde Primero, observa que el tiempo medio en la escuela se acerca a 3.08 años.
- Cambia el estado inicial a Tercero y verifica que el tiempo esperado baja a 1.11 años.

## Ejemplo

Con la matriz anual (Primero, Segundo, Tercero, Titulado, Baja):

1. Tercero: $t_3 = 1 + 0.1\,t_3$, de donde $t_3 = 1/0.9 = 1.111$ años.
2. Segundo: $t_2 = 1 + 0.1\,t_2 + 0.85\,t_3$, así que $0.9\,t_2 = 1 + 0.944$ y $t_2 = 2.160$ años.
3. Primero: $t_1 = 1 + 0.15\,t_1 + 0.75\,t_2$, así que $0.85\,t_1 = 1 + 1.620$ y $t_1 = 3.083$ años.
4. Un estudiante de nuevo ingreso pasa en promedio 3.08 años en la escuela, aunque la carrera dura tres: los repetidores alargan la estancia y las bajas la acortan.
5. La desviación estándar de esa duración es cercana a 0.98 años.

:::figura[El ejemplo de la carrera técnica: la duración promedio de las corridas desde Primero se acerca a 3.08 años.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: tiempos
estados:
  - Primero
  - Segundo
  - Tercero
  - Titulado
  - Baja
matriz:
  - [0.15, 0.75, 0, 0, 0.1]
  - [0, 0.1, 0.85, 0, 0.05]
  - [0, 0, 0.1, 0.85, 0.05]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
corridas: 1500
```
:::

## Propiedades

- **Suma de visitas.** $t_i = \sum_j N_{ij}$: el tiempo hasta la absorción es la suma de las visitas esperadas a cada transitorio.
- **Varianza.** $\operatorname{Var}(D) = (2\mathbf{N} - \mathbf{I})\mathbf{t} - \mathbf{t}_{\text{sq}}$, entrada por entrada.
- **Cola geométrica.** $P(D > n) \le C\rho^n$ para algún $\rho < 1$: la duración tiene todos sus momentos finitos.
- **Ruina del jugador.** En un juego justo ($p = \tfrac12$) que empieza con capital $k$ y termina al llegar a 0 o a $M$, el tiempo esperado es $t_k = k(M - k)$, donde $k$ es el capital inicial y $M$ la meta.
- **Un solo transitorio.** Si $p_{ii} = s$ es la única forma de seguir, $t_i = 1/(1 - s)$, la media de una geométrica.

:::figura[Propiedad de un solo transitorio: desde Tercero, que solo puede repetirse con probabilidad 0.1, el tiempo esperado es 1/0.9 = 1.11 años.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: tiempos
estados:
  - Primero
  - Segundo
  - Tercero
  - Titulado
  - Baja
matriz:
  - [0.15, 0.75, 0, 0, 0.1]
  - [0, 0.1, 0.85, 0, 0.05]
  - [0, 0, 0.1, 0.85, 0.05]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 2
corridas: 1500
```
:::

## Errores comunes

- **Olvidar el 1.** Cada ecuación incluye el paso que se da desde el estado actual.
- **Incluir los estados absorbentes en la suma.** Sus tiempos restantes son 0; la suma recorre solo transitorios.
- **Confundir el tiempo esperado con el típico.** Con varianza grande, muchas corridas terminan mucho antes o mucho después de $t_i$.

:::figura[Error común: tiempo esperado contra típico. En un juego de mesa con casillas de retroceso, la duración tiene una cola larga y muchas partidas terminan antes de la media.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: tiempos
estados:
  - Salida
  - Casilla 1
  - Casilla 2
  - Meta
matriz:
  - [0.2, 0.5, 0.3, 0]
  - [0.4, 0.1, 0.3, 0.2]
  - [0.3, 0.1, 0.1, 0.5]
  - [0, 0, 0, 1]
inicial: 0
corridas: 1500
```
:::

## Conexiones

Se obtiene con el mismo análisis del primer paso que las [[probabilidades-de-absorcion]], ahora para la [[esperanza-matematica]] de la duración. En la [[ruina-del-jugador-como-proceso]] es la duración esperada del juego, y la duración de un estado con permanencia constante sigue una [[distribucion-geometrica]]. La [[linealidad-de-la-esperanza]] justifica sumar las visitas a cada estado.

## Formulario

:::formula[Ecuación del primer paso]
$$
t_i = 1 + \sum_{j \in T} p_{ij}\, t_j
$$

- $t_i$, $t_j$: tiempos esperados desde $i$ y desde $j$.
- $T$: estados transitorios.
- $p_{ij}$: probabilidad de pasar de $i$ a $j$.
- $1$: el paso que se da desde $i$.
:::

:::formula[Forma matricial]
$$
\mathbf{t} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{1} = \mathbf{N}\mathbf{1}
$$

- $\mathbf{t}$: vector de tiempos esperados.
- $\mathbf{I}$: identidad; $\mathbf{Q}$: transiciones entre transitorios.
- $\mathbf{N}$: matriz fundamental.
- $\mathbf{1}$: vector de unos.
:::

:::formula[Varianza de la duración]
$$
\operatorname{Var}(D) = (2\mathbf{N} - \mathbf{I})\mathbf{t} - \mathbf{t}_{\text{sq}}
$$

- $D$: número de pasos hasta la absorción.
- $\mathbf{N}$: matriz fundamental; $\mathbf{I}$: identidad.
- $\mathbf{t}$: tiempos esperados; $\mathbf{t}_{\text{sq}}$: sus cuadrados.
:::

:::formula[Un solo estado con permanencia]
$$
t_i = \frac{1}{1 - p_{ii}}
$$

- $t_i$: tiempo esperado hasta la absorción desde $i$.
- $p_{ii}$: probabilidad de permanecer en $i$ cuando no hay otros transitorios a los que ir.
:::
