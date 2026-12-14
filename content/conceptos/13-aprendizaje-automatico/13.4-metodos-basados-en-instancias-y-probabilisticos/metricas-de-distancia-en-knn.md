---
id: metricas-de-distancia-en-knn
titulo: Métricas de distancia en kNN
titulo_en: Distance metrics for kNN
alias:
  - distancia de Minkowski en kNN
  - distancia Manhattan
  - distancia de Chebyshev
modulo: 13
submodulo: '13.4'
orden: 3
nivel: basico
prerrequisitos:
  - k-vecinos-mas-cercanos-knn
etiquetas:
  - kNN
  - distancias
  - escalamiento
  - geometría
resumen: >
  La métrica define quiénes son los vecinos en kNN. Las distancias de Minkowski cambian la forma de la bola
  alrededor del punto de consulta: círculo con L2, rombo con L1 y cuadrado con L-infinito.
formula: 'd_p(\mathbf{x}, \mathbf{z}) = \Big(\sum_{j=1}^{d} |x_j - z_j|^p\Big)^{1/p}, \qquad d_\infty(\mathbf{x}, \mathbf{z}) = \max_j |x_j - z_j|'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: metricas
    metrica: manhattan
    k: 7
    dispersion: 1.2
    puntos: 90
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

En una ciudad con calles en cuadrícula, la distancia que importa para ir de una esquina a otra no es la línea recta sino la suma de cuadras horizontales y verticales: la distancia Manhattan. En un tablero de ajedrez, el rey llega a cualquier casilla en tantos movimientos como la mayor de las dos diferencias: la distancia de Chebyshev. La distancia euclidiana, la de la regla, es solo una opción más.

Para kNN, elegir la distancia es elegir qué significa "parecido". Los puntos a distancia menor que $r$ del punto de consulta forman su bola, y su forma depende de la métrica: un círculo con la euclidiana, un rombo con Manhattan y un cuadrado con Chebyshev. Al crecer hasta contener k puntos, bolas de formas distintas pueden atrapar vecinos distintos y cambiar la predicción.

Más importante aún que la fórmula es la escala de las variables: cualquier métrica suma diferencias entre variables, y si una se mide en miles y otra en unidades, la primera decide todo.

## Definición

:::definicion[Distancias de Minkowski]
Para $\mathbf{x}, \mathbf{z} \in \mathbb{R}^d$ y $p \ge 1$,
$$
d_p(\mathbf{x}, \mathbf{z}) = \Big(\sum_{j=1}^{d} |x_j - z_j|^p\Big)^{1/p},
$$
con los casos $p = 2$ (euclidiana), $p = 1$ (Manhattan) y el límite $p \to \infty$, $d_\infty(\mathbf{x}, \mathbf{z}) = \max_j |x_j - z_j|$ (Chebyshev).
:::

Otras opciones son la distancia de Mahalanobis, $\sqrt{(\mathbf{x} - \mathbf{z})^\top \boldsymbol{\Sigma}^{-1} (\mathbf{x} - \mathbf{z})}$, que corrige escalas y correlaciones, y la distancia de Hamming para variables categóricas.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$, $\mathbf{z}$: dos casos con $d$ variables; $x_j$, $z_j$: su variable $j$.
- $p$: exponente de la distancia de Minkowski.
- $d_p$: distancia de orden $p$; $d_\infty$: distancia de Chebyshev.
- $\boldsymbol{\Sigma}$: matriz de covarianza de las variables.
:::

## Cómo usar la visualización

La línea discontinua es la bola de la métrica elegida alrededor del punto de consulta; crece con cada paso hasta contener al siguiente vecino. El panel indica cuántos de los $k$ vecinos coinciden con los que darían las otras dos métricas, y el fondo muestra las regiones de kNN con la métrica elegida.

Se controlan k, la métrica y la dispersión de los grupos.

Experimentos sugeridos:

- Cambia entre las tres métricas y observa la forma de la bola: círculo, rombo y cuadrado.
- Observa en el panel cuántos vecinos se comparten entre métricas: los más cercanos casi siempre coinciden y los del borde cambian.
- Compara las regiones de decisión: con Manhattan y Chebyshev las fronteras tienden a seguir direcciones horizontales, verticales o diagonales.

## Ejemplo

Se comparan dos casas con variables escaladas: $\mathbf{x} = (1, 4)$ y $\mathbf{z} = (4, 0)$.

1. Diferencias: $|1 - 4| = 3$ y $|4 - 0| = 4$.
2. Euclidiana: $\sqrt{9 + 16} = 5$.
3. Manhattan: $3 + 4 = 7$.
4. Chebyshev: $\max(3, 4) = 4$.
5. Siempre $d_\infty \le d_2 \le d_1$; con un tercer punto $\mathbf{w} = (5, 4)$, a distancias 4 por las tres métricas de $\mathbf{x}$, el orden de cercanía entre $\mathbf{z}$ y $\mathbf{w}$ cambia según la métrica: con Chebyshev empatan, con la euclidiana gana $\mathbf{w}$.

:::figura[El ejemplo de las tres métricas con siete vecinos: con la distancia Manhattan la bola es un rombo y algunos vecinos del borde difieren de los euclidianos.]{componente="InstanceLab"}
```yaml
modo: metricas
metrica: manhattan
k: 7
dispersion: 1.2
puntos: 90
```
:::

## Propiedades

- **Orden entre normas.** $d_\infty \le d_2 \le d_1 \le \sqrt{d}\, d_2$.
- **Forma de la bola.** Rombo para $p = 1$, círculo para $p = 2$ y cuadrado para $p = \infty$.
- **Escalamiento.** Estandarizar las variables cambia los vecinos de todas las métricas.
- **Robustez.** $p = 1$ es menos sensible que $p = 2$ a diferencias grandes en una sola variable.

:::figura[Propiedad de la forma de la bola: con la distancia de Chebyshev la bola es un cuadrado y comparte la mayoría, pero no todos, los vecinos con las demás métricas.]{componente="InstanceLab"}
```yaml
modo: metricas
metrica: chebyshev
k: 9
dispersion: 1.2
puntos: 90
```
:::

## Errores comunes

- **Comparar variables en escalas distintas.** La variable de mayor rango decide los vecinos con cualquier métrica.
- **Usar la distancia euclidiana con variables categóricas codificadas como números.** La diferencia entre "categoría 1" y "categoría 3" no significa nada.
- **Creer que la métrica nunca importa.** Cambia sobre todo los vecinos del borde, que deciden los casos dudosos.

:::figura[Error común: suponer que la métrica no cambia nada. Con muchos vecinos y grupos mezclados, la métrica euclidiana y las demás no comparten todos los vecinos.]{componente="InstanceLab"}
```yaml
modo: metricas
metrica: euclidiana
k: 15
dispersion: 1.8
puntos: 90
```
:::

## Conexiones

Usa las [[normas-vectoriales]] y las [[distancias]] para definir la vecindad de [[k-vecinos-mas-cercanos-knn]]. La [[distancia-de-mahalanobis]] corrige escalas y correlaciones, y la [[estandarizacion]] es un paso previo casi obligatorio.

## Formulario

:::formula[Distancia de Minkowski]
$$
d_p(\mathbf{x}, \mathbf{z}) = \Big(\sum_{j=1}^{d} |x_j - z_j|^p\Big)^{1/p}
$$

- $p \ge 1$; $d$: número de variables.
:::

:::formula[Casos particulares]
$$
d_1 = \sum_j |x_j - z_j|, \qquad d_2 = \sqrt{\sum_j (x_j - z_j)^2}, \qquad d_\infty = \max_j |x_j - z_j|
$$

- Manhattan, euclidiana y Chebyshev.
:::

:::formula[Distancia de Mahalanobis]
$$
d_M(\mathbf{x}, \mathbf{z}) = \sqrt{(\mathbf{x} - \mathbf{z})^\top \boldsymbol{\Sigma}^{-1} (\mathbf{x} - \mathbf{z})}
$$

- $\boldsymbol{\Sigma}$: covarianza de las variables.
:::
