---
id: funciones-de-covarianza-para-procesos-gaussianos
titulo: Funciones de covarianza para procesos gaussianos
titulo_en: Covariance functions for Gaussian processes
alias:
  - núcleos de procesos gaussianos
  - kernel gaussiano
  - núcleo de Matérn
  - núcleo periódico
modulo: 13
submodulo: '13.8'
orden: 2
nivel: avanzado
prerrequisitos:
  - regresion-con-procesos-gaussianos
etiquetas:
  - procesos gaussianos
  - núcleos
  - suavidad
  - escala de longitud
resumen: >
  La función de covarianza dice qué tan parecidos son los valores de la función en dos entradas. Elige la
  suavidad, la escala y la forma de las funciones posibles: gaussiana, Matérn, periódica o lineal.
formula: 'k_{\text{RBF}}(x, x'') = \sigma_f^2 \exp\Big(-\frac{(x - x'')^2}{2l^2}\Big)'
visualizacion:
  componente: GaussianProcessViz
  parametros:
    modo: covarianza
    nucleo: rbf
referencias:
  - clave: bishop
    capitulo: '6.4'
  - clave: murphy
publicado: true
---

## Intuición

En un proceso gaussiano no se elige la forma de la función, sino qué tan relacionados están sus valores en distintos lugares. Si la temperatura de las $10{:}00$ dice mucho sobre la de las $10{:}05$ pero poco sobre la de las $18{:}00$, la covarianza entre dos instantes debe ser alta cuando están cerca y caer con la distancia. La función de covarianza, o núcleo, codifica justo eso.

La rapidez con la que cae la covarianza fija la escala de longitud: si cae en una unidad, la función puede cambiar de dirección cada unidad; si cae en cuatro, la función es lenta y amplia. La forma de la caída fija la suavidad: el núcleo gaussiano produce funciones infinitamente derivables y el de Matérn con parámetro 3/2, funciones más ásperas. Otros núcleos imponen estructuras: el periódico repite el patrón, el lineal produce rectas. Elegir el núcleo es elegir el tipo de curvas que el modelo considera posibles.

## Definición

:::definicion[Función de covarianza]
Una función $k : \mathcal{X} \times \mathcal{X} \to \mathbb{R}$ es una función de covarianza válida si es simétrica y, para cualesquiera $x_1, \dots, x_n$, la matriz $[k(x_i, x_j)]$ es semidefinida positiva. Núcleos usuales en $\mathbb{R}$, con $r = |x - x'|$:
$$
k_{\text{RBF}} = \sigma_f^2 e^{-r^2/(2l^2)}, \quad k_{3/2} = \sigma_f^2\Big(1 + \tfrac{\sqrt{3}r}{l}\Big)e^{-\sqrt{3}r/l}, \quad k_{\text{per}} = \sigma_f^2 e^{-2\sin^2(\pi r/p)/l^2}, \quad k_{\text{lin}} = \sigma_b^2\, x x'.
$$
:::

:::nota[Qué significa cada símbolo]
- $k(x, x')$: covarianza entre $f(x)$ y $f(x')$.
- $\mathcal{X}$: conjunto de entradas.
- $r$: distancia entre las entradas.
- $l$: escala de longitud; $\sigma_f^2$: varianza de la señal.
- $p$: período del núcleo periódico.
- $\sigma_b^2$: varianza de la pendiente en el núcleo lineal.
- $k_{\text{RBF}}$, $k_{3/2}$, $k_{\text{per}}$, $k_{\text{lin}}$: núcleo gaussiano, de Matérn 3/2, periódico y lineal.
:::

## Cómo usar la visualización

A la izquierda se dibuja la covarianza $k(0, x)$ entre el valor en 0 y el valor en $x$; a la derecha, tres funciones muestreadas del prior con ese núcleo. La reproducción alarga la escala de longitud: 0.3, 0.5, 1, 2 y 4; la semilla cambia las funciones.

Con el núcleo gaussiano y escala 0.3, $k(0, 1) = 0.004$ y las funciones oscilan rápido; con escala 1, $k(0, 1) = 0.607$ y $k(0, 3) = 0.011$; con escala 4, $k(0, 1) = 0.969$ y $k(0, 3) = 0.755$, y las funciones apenas se doblan en todo el intervalo.

## Ejemplo

Se comparan dos núcleos con escala $l = 1$ y $\sigma_f^2 = 1$ para entradas separadas por $r = 1$ y $r = 3$.

1. Gaussiano: $k(0, 1) = e^{-1/2} = 0.607$ y $k(0, 3) = e^{-9/2} = 0.011$.
2. Matérn 3/2: $k(0, 1) = (1 + \sqrt{3})e^{-\sqrt{3}} = 2.732 \cdot 0.177 = 0.483$.
3. $k(0, 3) = (1 + 3\sqrt{3})e^{-3\sqrt{3}} = 6.196 \cdot 0.0055 = 0.034$.
4. A distancia 1 el núcleo de Matérn correlaciona menos que el gaussiano y a distancia 3, más: sus funciones son más ásperas de cerca y con dependencia de cola más larga.

:::figura[Núcleo de Matérn 3/2: la covarianza tiene un pico agudo en 0 y las funciones son ásperas; con escala 1, k(0, 1) = 0.483 y k(0, 3) = 0.034, y con escala 4, 0.929 y 0.627.]{componente="GaussianProcessViz"}
```yaml
modo: covarianza
nucleo: matern32
```
:::

## Propiedades

- **Suma y producto:** la suma y el producto de núcleos válidos son núcleos válidos; así se combinan tendencias, periodicidades y ruido.
- **Estacionariedad:** los núcleos que solo dependen de $x - x'$ tratan igual todas las zonas del eje.
- **Periodicidad:** el núcleo periódico da covarianza 1 entre puntos separados por un múltiplo del período, y sus funciones repiten el patrón.

:::figura[Núcleo periódico con período 2: k(0, 1) y k(0, 3) son iguales, 0.135 con escala 1 y 0.607 con escala 2, porque 3 y 1 están en la misma fase; las funciones se repiten cada dos unidades.]{componente="GaussianProcessViz"}
```yaml
modo: covarianza
nucleo: periodica
```
:::

- **Suavidad:** las funciones del núcleo gaussiano son infinitamente derivables; las de Matérn con parámetro $\nu$ lo son $\lceil \nu \rceil - 1$ veces.
- **Teorema de Bochner:** un núcleo estacionario es válido si y solo si es la transformada de Fourier de una medida no negativa.

## Errores comunes

- **Pensar que cualquier función de similitud sirve.** Si la matriz $[k(x_i, x_j)]$ puede tener valores propios negativos, el modelo asigna varianzas negativas; la condición de semidefinición positiva es obligatoria.
- **Usar el núcleo lineal esperando curvas.** El núcleo lineal produce rectas que pasan por el origen: el proceso equivale a una regresión lineal bayesiana.

:::figura[Núcleo lineal: las funciones muestreadas son rectas por el origen y su varianza crece con la distancia a 0; la covarianza k(1, x) es una recta, con k(1, 2) = 0.150 al inicio y 2 al final.]{componente="GaussianProcessViz"}
```yaml
modo: covarianza
nucleo: lineal
```
:::

- **Fijar la escala de longitud a ojo.** Una escala demasiado corta interpola el ruido y una demasiado larga ignora la estructura; se elige con la verosimilitud marginal o con validación.

## Conexiones

Definen el prior de la [[regresion-con-procesos-gaussianos]]. Sus parámetros, como la escala de longitud, se eligen en [[hiperparametros-de-procesos-gaussianos]]. La condición de validez es la de las [[matrices-definidas-positivas-y-semidefinidas]], y el núcleo gaussiano tiene la forma de la [[distribucion-normal]].

## Formulario

:::formula[Núcleo gaussiano]
$$
k(x, x') = \sigma_f^2 \exp\Big(-\frac{(x - x')^2}{2l^2}\Big)
$$

- $\sigma_f^2$: varianza de la señal; $l$: escala de longitud; $x$, $x'$: entradas.
:::

:::formula[Núcleo de Matérn 3/2]
$$
k(r) = \sigma_f^2\Big(1 + \frac{\sqrt{3}\,r}{l}\Big)e^{-\sqrt{3}\,r/l}
$$

- $r = |x - x'|$: distancia; $l$: escala; $\sigma_f^2$: varianza.
:::

:::formula[Núcleo periódico]
$$
k(x, x') = \sigma_f^2\exp\Big(-\frac{2\sin^2(\pi|x - x'|/p)}{l^2}\Big)
$$

- $p$: período; $l$: escala dentro de cada período.
:::

:::formula[Núcleo lineal]
$$
k(x, x') = \sigma_b^2\, x\, x'
$$

- $\sigma_b^2$: varianza de la pendiente; las funciones son rectas $f(x) = w x$ con $w \sim \mathcal{N}(0, \sigma_b^2)$.
:::
