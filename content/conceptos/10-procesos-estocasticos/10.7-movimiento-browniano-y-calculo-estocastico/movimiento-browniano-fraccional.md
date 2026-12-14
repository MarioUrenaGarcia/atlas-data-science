---
id: movimiento-browniano-fraccional
titulo: Movimiento browniano fraccional
titulo_en: Fractional Brownian motion
alias:
  - fBm
  - exponente de Hurst
  - ruido gaussiano fraccional
  - memoria larga
modulo: 10
submodulo: '10.7'
orden: 21
nivel: avanzado
prerrequisitos:
  - propiedades-de-las-trayectorias-brownianas
  - estacionariedad-estricta-y-debil
etiquetas:
  - procesos gaussianos
  - memoria larga
  - autosimilaridad
  - exponente de Hurst
resumen: >
  Proceso gaussiano autosimilar con exponente de Hurst H cuyos incrementos están correlacionados: positivamente
  si H > 1/2 (persistencia) y negativamente si H < 1/2. Con H = 1/2 es el movimiento browniano.
formula: '\operatorname{Cov}(B^H_s, B^H_t) = \tfrac{1}{2}\big(s^{2H} + t^{2H} - |t - s|^{2H}\big), \qquad \operatorname{Var}(B^H_t - B^H_s) = |t - s|^{2H}'
visualizacion:
  componente: BrownianLab
  parametros:
    modo: fraccional
    hurst: 0.75
referencias:
  - clave: durrett
  - clave: brockwell-davis
publicado: true
---

## Intuición

Hurst estudió por décadas los niveles del río Nilo y encontró que los años secos tendían a venir en rachas largas y los húmedos también, más de lo que permitiría un ruido independiente año con año. La variación del nivel acumulado en un periodo de $n$ años no crecía como $\sqrt{n}$, sino como $n^{0.7}$, aproximadamente.

El movimiento browniano fraccional captura ese comportamiento. Es gaussiano y autosimilar, como el movimiento browniano, pero en lugar de escalar con exponente 1/2 escala con un exponente $H$ entre 0 y 1: en un intervalo de duración $h$, la desviación del incremento es $h^H$. Si $H > 1/2$, los incrementos están correlacionados positivamente: una subida hace más probable otra subida y la trayectoria es persistente y más suave. Si $H < 1/2$, se correlacionan negativamente: cada subida tiende a compensarse con una bajada y la trayectoria es áspera y antipersistente.

Con $H \ne 1/2$ los incrementos no son independientes ni el proceso es de Markov ni una semimartingala, así que el cálculo de Itô usual no se aplica directamente.

## Definición

:::definicion[Movimiento browniano fraccional]
Para $H \in (0, 1)$, el movimiento browniano fraccional $B^H$ es el proceso gaussiano centrado con $B^H_0 = 0$ y
$$
\operatorname{Cov}(B^H_s, B^H_t) = \tfrac{1}{2}\big(s^{2H} + t^{2H} - |t - s|^{2H}\big).
$$
:::

Sus incrementos son estacionarios con $\operatorname{Var}(B^H_t - B^H_s) = |t - s|^{2H}$, y es autosimilar: $B^H_{ct} \overset{d}{=} c^H B^H_t$. Los incrementos de paso unitario, el ruido gaussiano fraccional, tienen autocovarianza
$$
\rho(k) = \tfrac{1}{2}\big(|k + 1|^{2H} - 2|k|^{2H} + |k - 1|^{2H}\big) \sim H(2H - 1) k^{2H - 2},
$$
y si $H > 1/2$ la suma $\sum_k \rho(k)$ diverge: memoria larga.

:::nota[Qué significa cada símbolo]
- $B^H_t$: movimiento browniano fraccional en el tiempo $t$.
- $H$: exponente de Hurst, entre 0 y 1.
- $s$, $t$: dos tiempos; $|t - s|$: su separación.
- $c > 0$: factor de escala del tiempo.
- $\rho(k)$: autocovarianza de los incrementos separados $k$ pasos.
- $\sim$: comportamiento asintótico para $k$ grande.
:::

## Cómo usar la visualización

Arriba se dibuja una trayectoria del movimiento browniano fraccional junto a un movimiento browniano ordinario generado con los mismos números aleatorios, para comparar su forma. Abajo a la izquierda, la autocorrelación teórica de los incrementos se compara con la estimada en muchas trayectorias. Abajo a la derecha, la varianza de los incrementos contra el desfase, en escala logarítmica, tiene pendiente $2H$. La simulación usa el método exacto de Davies-Harte, basado en la transformada rápida de Fourier.

Se controla el exponente de Hurst.

Experimentos sugeridos:

- Con $H = 0.75$, observa que la trayectoria es más suave y persistente que la browniana y que $\rho(1) = 0.41$.
- Baja $H$ a 0.25 y observa la trayectoria áspera y la correlación negativa $\rho(1) = -0.29$.
- Verifica que la pendiente estimada en la gráfica logarítmica se acerca a $2H$.

## Ejemplo

Se modela el nivel acumulado de un río con $H = 0.75$ y se compara con un movimiento browniano.

1. Correlación entre incrementos consecutivos: $\rho(1) = 2^{2H - 1} - 1 = 2^{0.5} - 1 = 0.414$.
2. Varianza del cambio en 4 años frente a 1 año: $4^{2H} = 4^{1.5} = 8$, contra 4 para el movimiento browniano.
3. Desviación en 100 años relativa a 1 año: $100^{0.75} = 31.6$, contra $100^{0.5} = 10$.
4. Correlación a 10 años: $\rho(10) = \tfrac{1}{2}(11^{1.5} - 2 \cdot 10^{1.5} + 9^{1.5}) = 0.119$, que decae muy despacio.
5. Con $H = 0.25$, $\rho(1) = 2^{-0.5} - 1 = -0.293$: un año húmedo tiende a seguirse de uno seco.

:::figura[El ejemplo con H = 0.75: la trayectoria es persistente, la autocorrelación estimada de los incrementos sigue a la teórica con ρ(1) = 0.41 y la pendiente de la varianza se acerca a 1.5.]{componente="BrownianLab"}
```yaml
modo: fraccional
hurst: 0.75
```
:::

## Propiedades

- **Autosimilaridad.** $B^H_{ct} \overset{d}{=} c^H B^H_t$.
- **Regularidad.** Las trayectorias son Hölder de todo orden menor que $H$: más suaves con $H$ grande.
- **Memoria larga.** Si $H > 1/2$, las autocorrelaciones decaen como $k^{2H - 2}$ y su suma diverge.
- **No es semimartingala.** Para $H \ne 1/2$ su variación cuadrática es 0 (si $H > 1/2$) o infinita (si $H < 1/2$), y la integral de Itô no se define de la manera usual.
- **Caso browniano.** Con $H = 1/2$ los incrementos son independientes y se recupera el movimiento browniano.

:::figura[Propiedad del caso browniano: con H = 0.5 las dos trayectorias coinciden y la autocorrelación de los incrementos es cero desde el desfase 1.]{componente="BrownianLab"}
```yaml
modo: fraccional
hurst: 0.5
```
:::

## Errores comunes

- **Simularlo como un movimiento browniano reescalado.** Multiplicar un browniano por $t^{H - 1/2}$ no da la covarianza correcta; hay que generar ruido correlacionado, por ejemplo con Cholesky o Davies-Harte.
- **Confundir memoria larga con tendencia.** Una trayectoria persistente parece tener tendencia, pero el proceso tiene media cero.
- **Aplicar fórmulas de procesos de Markov.** El futuro depende de todo el pasado, no solo del valor actual.

:::figura[Error común: confundir persistencia con tendencia. Con H = 0.9 la trayectoria parece tener una dirección definida, aunque la media del proceso es cero.]{componente="BrownianLab"}
```yaml
modo: fraccional
hurst: 0.9
```
:::

## Conexiones

Generaliza las [[propiedades-de-las-trayectorias-brownianas]] de autosimilaridad con exponente $H$ en lugar de 1/2, y sus incrementos tienen una [[funcion-de-autocorrelacion]] que decae como potencia. Es un ejemplo de [[procesos-gaussianos-como-procesos-estocasticos|proceso gaussiano]] con [[estacionariedad-estricta-y-debil|incrementos estacionarios]] que no es de Markov, a diferencia del [[movimiento-browniano]] y de los [[procesos-de-levy]].

## Formulario

:::formula[Covarianza]
$$
\operatorname{Cov}(B^H_s, B^H_t) = \tfrac{1}{2}\big(s^{2H} + t^{2H} - |t - s|^{2H}\big)
$$

- $H$: exponente de Hurst; $s$, $t$: tiempos.
:::

:::formula[Varianza de los incrementos]
$$
\operatorname{Var}(B^H_t - B^H_s) = |t - s|^{2H}
$$

- $|t - s|$: duración del intervalo.
:::

:::formula[Autocovarianza del ruido gaussiano fraccional]
$$
\rho(k) = \tfrac{1}{2}\big(|k + 1|^{2H} - 2|k|^{2H} + |k - 1|^{2H}\big)
$$

- $k$: desfase entre incrementos de paso unitario.
- $\rho(1) = 2^{2H - 1} - 1$.
:::

:::formula[Autosimilaridad]
$$
B^H_{ct} \overset{d}{=} c^H B^H_t
$$

- $c > 0$: factor de escala del tiempo.
:::
