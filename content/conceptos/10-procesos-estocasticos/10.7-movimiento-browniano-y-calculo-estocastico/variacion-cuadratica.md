---
id: variacion-cuadratica
titulo: Variación cuadrática
titulo_en: Quadratic variation
alias:
  - variación cuadrática del movimiento browniano
  - corchete de una martingala
  - '[W]_t'
modulo: 10
submodulo: '10.7'
orden: 4
nivel: avanzado
prerrequisitos:
  - movimiento-browniano
  - convergencia-en-media-cuadratica
etiquetas:
  - movimiento browniano
  - variación cuadrática
  - cálculo estocástico
  - particiones
resumen: >
  Límite de la suma de cuadrados de los incrementos de un proceso sobre particiones cada vez más finas. Para
  el movimiento browniano vale t, aunque la suma de los valores absolutos diverge.
formula: '[W]_t = \lim_{\|\Pi\| \to 0} \sum_{k} \big(W_{t_k} - W_{t_{k-1}}\big)^2 = t'
visualizacion:
  componente: BrownianLab
  parametros:
    modo: variacion
    horizonte: 1
    sigma: 1
    nivelMaximo: 12
referencias:
  - clave: oksendal
  - clave: durrett
publicado: true
---

## Intuición

Para medir qué tanto sube y baja una curva en un intervalo, se divide el intervalo en pedazos y se suman los cambios en valor absoluto. Para una curva suave, esa suma se estabiliza en la longitud vertical recorrida. Si en lugar de los cambios se suman sus cuadrados, la suma se va a cero: cada cambio es del orden del ancho del pedazo, su cuadrado es del orden del ancho al cuadrado, y la suma de $n$ de esos términos es del orden de $1/n$.

Con el movimiento browniano todo se invierte. En un pedazo de ancho $1/n$ el cambio típico es del orden de $1/\sqrt{n}$. La suma de $n$ valores absolutos es del orden de $\sqrt{n}$ y crece sin límite: la trayectoria recorre una distancia vertical infinita. La suma de $n$ cuadrados, en cambio, es del orden de $n \cdot 1/n = 1$, y por la ley de los grandes números se concentra en la longitud del intervalo.

Esa suma de cuadrados, la variación cuadrática, es la cantidad que el cálculo ordinario descarta y el cálculo de Itô conserva. En notación abreviada se escribe $(dW_t)^2 = dt$.

## Definición

:::definicion[Variación cuadrática]
Para un proceso $X$ y una partición $\Pi = \{0 = t_0 < t_1 < \dots < t_n = t\}$ con norma $\|\Pi\| = \max_k (t_k - t_{k-1})$, la variación cuadrática es
$$
[X]_t = \lim_{\|\Pi\| \to 0} \sum_{k=1}^{n} \big(X_{t_k} - X_{t_{k-1}}\big)^2,
$$
cuando el límite existe en probabilidad.
:::

:::teorema[Variación cuadrática del movimiento browniano]
Para el movimiento browniano, $[W]_t = t$, y la convergencia es en media cuadrática:
$$
\mathbb{E}\Big[\Big(\sum_{k=1}^{n} (\Delta W_k)^2 - t\Big)^2\Big] = 2 \sum_{k=1}^{n} (t_k - t_{k-1})^2 \le 2\,t\,\|\Pi\| \to 0.
$$
Para $\sigma W$, la variación cuadrática es $\sigma^2 t$.
:::

:::nota[Qué significa cada símbolo]
- $X$: proceso; $W$: movimiento browniano.
- $\Pi$: partición de $[0, t]$ con puntos $t_0, \dots, t_n$.
- $\|\Pi\|$: longitud del intervalo más largo de la partición.
- $\Delta W_k = W_{t_k} - W_{t_{k-1}}$: incremento en el intervalo $k$.
- $[X]_t$: variación cuadrática hasta el tiempo $t$.
- $n$: número de intervalos.
- $\sigma$: volatilidad.
:::

## Cómo usar la visualización

Arriba se ve una trayectoria muy fina de $\sigma W$ en gris y, en azul, la poligonal que une sus valores en una partición de $n$ intervalos. Cada paso de la animación duplica $n$. La gráfica inferior izquierda, en escala logarítmica, traza la suma de cuadrados y la suma de valores absolutos contra $n$, con la línea de $\sigma^2 T$. La inferior derecha acumula los cuadrados en la partición más fina a lo largo del tiempo, junto a la recta $\sigma^2 t$.

Se controlan el horizonte, la volatilidad y la partición más fina.

Experimentos sugeridos:

- Verifica que la suma de cuadrados se estabiliza cerca de $\sigma^2 T = 1$ y la de valores absolutos sigue creciendo con pendiente 1/2 en la escala logarítmica.
- Cambia el horizonte a 2 y observa que la suma de cuadrados se estabiliza cerca de 2.
- Con $\sigma = 2$, verifica que el límite se multiplica por 4.

## Ejemplo

Se parte $[0, 1]$ en $n = 4$ intervalos de longitud $0.25$ y se observan los incrementos $0.30$, $-0.62$, $0.41$ y $0.18$ de un movimiento browniano.

1. Suma de cuadrados: $0.09 + 0.3844 + 0.1681 + 0.0324 = 0.675$.
2. Valor esperado de esa suma: $4 \cdot 0.25 = 1$; su varianza es $2 \cdot 4 \cdot 0.25^2 = 0.5$, desviación 0.71, así que 0.675 es un valor típico.
3. Con $n = 1024$ la varianza baja a $2/1024 = 0.002$ y la desviación a 0.044: la suma queda casi siempre entre 0.9 y 1.1.
4. Suma de valores absolutos con $n = 4$: $1.51$; su valor esperado es $\sqrt{2 \cdot 4/\pi} = 1.60$.
5. Con $n = 1024$, el valor esperado de la suma de valores absolutos es $\sqrt{2 \cdot 1024/\pi} = 25.5$, y sigue creciendo como $\sqrt{n}$.

:::figura[El ejemplo en [0, 1] con particiones desde 1 hasta 4096 intervalos: la suma de cuadrados se estabiliza cerca de 1 y la de valores absolutos supera 50.]{componente="BrownianLab"}
```yaml
modo: variacion
horizonte: 1
sigma: 1
nivelMaximo: 12
semilla: 7
```
:::

## Propiedades

- **Determinista.** Aunque la trayectoria es aleatoria, su variación cuadrática es el número $t$ casi seguramente, sobre particiones que se refinan.
- **Martingala compensada.** $W_t^2 - [W]_t = W_t^2 - t$ es una martingala.
- **Funciones suaves tienen variación cuadrática cero.** Si $f$ es derivable con derivada continua, $[f]_t = 0$; por eso en el cálculo ordinario no aparece.
- **Integral de Itô.** Para $X_t = \int_0^t H_s\, dW_s$, la variación cuadrática es $[X]_t = \int_0^t H_s^2\, ds$.

:::figura[Propiedad de proporcionalidad: con σ = 2 en el horizonte T = 2, la suma de cuadrados se estabiliza cerca de σ²T = 8.]{componente="BrownianLab"}
```yaml
modo: variacion
horizonte: 2
sigma: 2
nivelMaximo: 12
```
:::

## Errores comunes

- **Confundir variación cuadrática con varianza.** Coinciden en valor para el movimiento browniano, $\operatorname{Var}(W_t) = t = [W]_t$, pero la varianza promedia sobre muchas trayectorias y la variación cuadrática se mide en una sola.
- **Esperar que la suma de valores absolutos converja.** Diverge como $\sqrt{n}$; la longitud de una trayectoria browniana es infinita.
- **Usar particiones gruesas.** Con pocos intervalos la suma de cuadrados fluctúa mucho alrededor de $t$; su desviación es $t\sqrt{2/n}$ en particiones uniformes.

:::figura[Error común: partición gruesa. Con la partición más fina en solo 64 intervalos, la suma de cuadrados todavía fluctúa notablemente alrededor de σ²T.]{componente="BrownianLab"}
```yaml
modo: variacion
horizonte: 1
sigma: 1
nivelMaximo: 6
```
:::

## Conexiones

Mide la irregularidad del [[movimiento-browniano]] descrita en las [[propiedades-de-las-trayectorias-brownianas]], y su convergencia es en [[convergencia-en-media-cuadratica|media cuadrática]]. Explica que $W_t^2 - t$ sea una [[martingala]] y es la fuente del término adicional del [[lema-de-ito]], que aparece al construir la [[integral-de-ito]]. El [[movimiento-browniano-con-deriva]] tiene la misma variación cuadrática que el movimiento sin deriva, porque la deriva es suave.

## Formulario

:::formula[Variación cuadrática]
$$
[X]_t = \lim_{\|\Pi\| \to 0} \sum_{k=1}^{n} \big(X_{t_k} - X_{t_{k-1}}\big)^2
$$

- $\Pi$: partición de $[0, t]$; $\|\Pi\|$: su intervalo más largo.
- $X_{t_k} - X_{t_{k-1}}$: incremento en el intervalo $k$.
- $n$: número de intervalos.
:::

:::formula[Movimiento browniano]
$$
[W]_t = t, \qquad [\sigma W]_t = \sigma^2 t
$$

- $W$: movimiento browniano estándar.
- $\sigma$: volatilidad.
:::

:::formula[Error en media cuadrática]
$$
\mathbb{E}\Big[\Big(\sum_{k=1}^{n} (\Delta W_k)^2 - t\Big)^2\Big] = 2 \sum_{k=1}^{n} (t_k - t_{k-1})^2
$$

- $\Delta W_k$: incremento del intervalo $k$.
- $t_k - t_{k-1}$: longitud del intervalo $k$.
:::

:::formula[Suma de valores absolutos]
$$
\mathbb{E}\Big[\sum_{k=1}^{n} |\Delta W_k|\Big] = \sqrt{\frac{2 t n}{\pi}}
$$

- $n$: número de intervalos iguales de $[0, t]$.
- La suma crece como $\sqrt{n}$, así que la variación total es infinita.
:::

:::formula[Notación diferencial]
$$
(dW_t)^2 = dt, \qquad dW_t\, dt = 0, \qquad (dt)^2 = 0
$$

- $dW_t$: incremento infinitesimal del movimiento browniano.
- $dt$: incremento infinitesimal del tiempo.
:::
