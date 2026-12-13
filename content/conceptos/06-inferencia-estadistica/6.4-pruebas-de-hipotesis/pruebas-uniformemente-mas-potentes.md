---
id: pruebas-uniformemente-mas-potentes
titulo: Pruebas uniformemente más potentes
titulo_en: Uniformly most powerful tests
alias:
  - prueba UMP
  - teorema de Karlin-Rubin
modulo: 6
submodulo: '6.4'
orden: 13
nivel: avanzado
prerrequisitos:
  - lema-de-neyman-pearson
  - curva-de-potencia
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - optimalidad
  - razón de verosimilitudes monótona
resumen: >
  Una prueba es uniformemente más potente si, con su nivel, tiene la mayor potencia contra todos los valores de
  una alternativa compuesta a la vez. Existe para alternativas unilaterales en familias con razón monótona.
formula: '\pi_\phi(\theta) \ge \pi_\psi(\theta)\quad \forall \theta \in \Theta_1,\ \forall \psi\ \text{de nivel}\ \alpha'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: curva-potencia
    n: 25
    colas: mayor
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
publicado: true
---

## Intuición

El lema de Neyman-Pearson da la mejor prueba contra una alternativa concreta, por ejemplo $\mu = 0.5$. Pero casi nunca se conoce el efecto exacto; la alternativa realista es "$\mu > 0$". Si la mejor prueba contra $\mu = 0.5$ resulta ser la misma que contra $\mu = 0.1$ y contra $\mu = 2$, esa prueba es la mejor contra toda la alternativa a la vez: es **uniformemente más potente** (UMP).

Esto ocurre cuando el cociente de verosimilitudes crece con un estadístico, como la media muestral en la normal: la región "$\bar{x}$ grande" sirve para cualquier efecto positivo. Para alternativas bilaterales falla: lo mejor contra efectos positivos es una cola derecha y contra negativos una izquierda, y ninguna prueba gana en ambos lados.

## Definición

:::definicion[Prueba UMP]
Una prueba $\phi$ de nivel $\alpha$ para $H_0: \theta \in \Theta_0$ es **uniformemente más potente** si $\pi_\phi(\theta) \ge \pi_\psi(\theta)$ para todo $\theta \in \Theta_1$ y toda prueba $\psi$ de nivel $\alpha$.
:::

:::teorema[Karlin-Rubin]
Si la familia tiene **razón de verosimilitudes monótona** en un estadístico $T$ (es decir, $L(\theta_2)/L(\theta_1)$ es creciente en $T$ para $\theta_2 > \theta_1$), la prueba que rechaza cuando $T > c$, con $P_{\theta_0}(T > c) = \alpha$, es UMP para $H_0: \theta \le \theta_0$ frente a $H_1: \theta > \theta_0$.
:::

Las familias exponenciales de un parámetro con parámetro natural creciente tienen razón monótona en su estadístico suficiente.

:::nota[Qué significa cada símbolo]
- $\phi$, $\psi$: pruebas; $\pi$: función de potencia; $\alpha$: nivel.
- $\Theta_0$, $\Theta_1$: valores bajo la nula y la alternativa; $\theta_0$: frontera.
- $T$: estadístico con razón monótona; $c$: valor crítico; $L$: verosimilitud.
:::

## Cómo usar la visualización

Curvas de potencia de la prueba de cola derecha para $n = 25$, 50 y 100. Para cualquier efecto positivo no existe otra prueba de nivel 0.05 con curva más alta.

Experimentos sugeridos:

1. Recorrer los efectos positivos: la curva sube hacia 1 sin cruzar ninguna mejor.
2. Observar los efectos negativos: la potencia cae por debajo de $\alpha$; la prueba no está diseñada para ellos.
3. Cambiar a dos colas: la curva es simétrica pero, del lado positivo, queda por debajo de la de una cola.

## Ejemplo

Normal con $\sigma = 1$, $H_0: \mu \le 0$ frente a $H_1: \mu > 0$, $n = 25$, $\alpha = 0.05$.

1. La verosimilitud tiene razón monótona en $\bar{x}$.
2. Por Karlin-Rubin, la prueba UMP rechaza si $\bar{x} > 1.645/5 = 0.329$.
3. Potencia en $\mu = 0.3$: $1 - \Phi(1.645 - 1.5) = 0.44$; en $\mu = 0.6$: $1 - \Phi(1.645 - 3) = 0.91$.
4. La prueba bilateral al 5 % tiene potencias 0.32 y 0.85 en esos mismos valores.

:::figura[Neyman-Pearson contra la alternativa 0.3 con 25 datos: la prueba óptima es la misma de cola derecha.]{componente="HypothesisTestViz"}
```yaml
modo: neyman-pearson
delta: 0.3
n: 25
```
:::

## Propiedades

- **Existencia limitada:** suele existir solo para alternativas unilaterales con un parámetro.
- **Bilaterales:** no hay UMP; se buscan pruebas UMP entre las insesgadas (UMPU), como la $t$ bilateral.
- **Estadístico suficiente:** la prueba UMP depende de los datos a través de él.
- **Nula compuesta:** para $H_0: \theta \le \theta_0$, el nivel se alcanza en la frontera $\theta_0$.

:::figura[Prueba de dos colas con 25 datos: insesgada y razonable en ambas direcciones, pero no la mejor en ninguna.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 25
colas: dos-colas
```
:::

## Errores comunes

- **Buscar una prueba UMP bilateral.** No existe en general.
- **Usar la prueba UMP de una cola cuando importan ambas direcciones.** Su potencia contra la dirección opuesta es casi nula.
- **Confundir "más potente" con "mejor en todo".** La optimalidad es solo de potencia, con el nivel fijo.

:::figura[La prueba UMP de cola izquierda frente a efectos positivos: su potencia es menor que alfa.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 25
colas: menor
```
:::

## Conexiones

Extiende el [[lema-de-neyman-pearson]] a alternativas compuestas y se lee en la [[curva-de-potencia]]. Usa la [[suficiencia]] y la estructura de la [[familia-exponencial]], y explica por qué las [[pruebas-de-una-y-dos-colas]] difieren en potencia.

## Formulario

:::formula[Definición de UMP]
$$
\pi_\phi(\theta) \ge \pi_\psi(\theta)\quad \forall \theta \in \Theta_1
$$

- $\pi_\phi$, $\pi_\psi$: funciones de potencia; $\phi$: prueba UMP; $\psi$: cualquier prueba del mismo nivel; $\theta$: parámetro; $\Theta_1$: valores de la alternativa.
:::

:::formula[Razón de verosimilitudes monótona]
$$
\theta_2 > \theta_1 \implies \frac{L(\theta_2;\, \mathbf{x})}{L(\theta_1;\, \mathbf{x})}\ \text{creciente en}\ T(\mathbf{x})
$$

- $\theta_1$, $\theta_2$: dos valores del parámetro; $L(\theta;\, \mathbf{x})$: verosimilitud con los datos $\mathbf{x}$; $T(\mathbf{x})$: estadístico.
:::

:::formula[Prueba UMP normal de cola derecha]
$$
\bar{x} > \mu_0 + z_{1-\alpha}\frac{\sigma}{\sqrt{n}}
$$

- $\bar{x}$: media muestral; $\mu_0$: frontera de la nula; $z_{1-\alpha}$: cuantil normal; $\sigma$: desviación; $n$: tamaño.
:::
