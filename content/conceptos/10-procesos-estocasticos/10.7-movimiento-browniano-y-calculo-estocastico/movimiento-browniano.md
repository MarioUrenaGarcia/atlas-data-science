---
id: movimiento-browniano
titulo: Movimiento browniano
titulo_en: Brownian motion
alias:
  - proceso de Wiener
  - movimiento browniano estándar
  - W_t
modulo: 10
submodulo: '10.7'
orden: 1
nivel: avanzado
prerrequisitos:
  - incrementos-independientes-y-estacionarios
  - procesos-gaussianos-como-procesos-estocasticos
etiquetas:
  - movimiento browniano
  - proceso de Wiener
  - procesos gaussianos
  - tiempo continuo
resumen: >
  Proceso continuo que empieza en 0 con incrementos independientes y normales de varianza igual a la
  duración del intervalo. Es el modelo básico de ruido en tiempo continuo.
formula: 'W_0 = 0, \qquad W_t - W_s \sim \mathcal{N}(0, t - s), \qquad \operatorname{Cov}(W_s, W_t) = \min(s, t)'
visualizacion:
  componente: StochasticPaths
  parametros:
    proceso: browniano
    valores:
      x0: 0
      mu: 0
      sigma: 1
    trayectorias: 200
    horizonte: 1
    pasos: 500
    corte: 0.5
referencias:
  - clave: durrett
  - clave: karlin-taylor
  - clave: oksendal
publicado: true
---

## Intuición

Un grano de polen suspendido en agua se mueve de manera errática porque millones de moléculas lo golpean desde todas direcciones. Ningún choque individual importa; lo que se ve es la suma de muchísimos empujones pequeños e independientes. Por el teorema central del límite, el desplazamiento en cualquier intervalo es aproximadamente normal, y como los choques de un intervalo no dependen de los de otro, los desplazamientos en intervalos ajenos son independientes.

El movimiento browniano es el objeto matemático que lleva esa idea al límite. Su posición en cualquier momento es normal, con varianza que crece en proporción al tiempo transcurrido: en el doble de tiempo, el doble de varianza, y la dispersión crece como la raíz del tiempo. Sus trayectorias son continuas, sin saltos, pero tan irregulares que no tienen pendiente en ningún punto.

Por esas propiedades se usa como fuente de ruido en casi todos los modelos de tiempo continuo: precios de activos, posición de partículas, errores de medición acumulados y señales en ingeniería.

## Definición

:::definicion[Movimiento browniano estándar]
Un proceso $(W_t)_{t \ge 0}$ es un movimiento browniano estándar si

1. $W_0 = 0$;
2. tiene incrementos independientes: para $0 \le t_0 < t_1 < \dots < t_k$, las variables $W_{t_1} - W_{t_0}, \dots, W_{t_k} - W_{t_{k-1}}$ son independientes;
3. sus incrementos son normales: $W_t - W_s \sim \mathcal{N}(0, t - s)$ para $s < t$;
4. sus trayectorias $t \mapsto W_t$ son continuas.
:::

Equivalentemente, es el proceso gaussiano centrado con covarianza $\operatorname{Cov}(W_s, W_t) = \min(s, t)$ y trayectorias continuas. Con $\sigma > 0$, el proceso $\sigma W_t$ tiene incrementos con varianza $\sigma^2 (t - s)$.

:::nota[Qué significa cada símbolo]
- $W_t$: posición del movimiento browniano en el tiempo $t$.
- $W_t - W_s$: incremento entre los tiempos $s$ y $t$.
- $\mathcal{N}(0, t - s)$: distribución normal con media 0 y varianza $t - s$.
- $\operatorname{Cov}(W_s, W_t)$: covarianza entre dos tiempos; $\min(s, t)$ es el menor de ellos.
- $t_0 < t_1 < \dots < t_k$: tiempos ordenados que definen intervalos ajenos.
- $\sigma$: escala o volatilidad del ruido.
:::

## Cómo usar la visualización

Se dibujan muchas trayectorias del movimiento browniano que se generan de izquierda a derecha; unas cuantas se destacan en color. La línea vertical marca un instante de corte $t$ y a la derecha se acumula el histograma de los valores en ese instante, junto con la densidad normal $\mathcal{N}(0, t)$. El panel compara la media y la varianza observadas en el corte con las teóricas.

Se controlan la volatilidad, el número de trayectorias y el instante del corte; la deriva se deja en cero para el movimiento estándar.

Experimentos sugeridos:

- Mueve el corte de $t = 0.25$ a $t = 1$ y verifica que la varianza observada se cuadruplica, de 0.25 a 1.
- Observa que el abanico de trayectorias se abre como $\sqrt{t}$, no en línea recta.
- Duplica la volatilidad y comprueba que la varianza en el corte se multiplica por 4.

## Ejemplo

La diferencia entre la temperatura de un sensor y su valor de calibración se modela como $\sigma W_t$ con $\sigma = 0.3$ grados por raíz de hora.

1. Después de $t = 4$ horas: $\sigma W_4 \sim \mathcal{N}(0, 0.09 \cdot 4) = \mathcal{N}(0, 0.36)$, desviación estándar 0.6 grados.
2. Probabilidad de que el error supere 1 grado en valor absoluto: $P(|Z| > 1/0.6) = P(|Z| > 1.667) = 0.096$.
3. Incremento entre la hora 4 y la hora 5: $\mathcal{N}(0, 0.09)$, independiente de lo ocurrido antes.
4. Covarianza entre los errores a las 2 y a las 5 horas: $0.09 \cdot \min(2, 5) = 0.18$.
5. Correlación: $0.18/\sqrt{0.18 \cdot 0.45} = \sqrt{2/5} = 0.632$.

:::figura[El ejemplo del sensor con σ = 0.3 en 4 horas: con el corte en t = 4, la desviación estándar observada se acerca a 0.6 grados.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 0
  mu: 0
  sigma: 0.3
trayectorias: 80
horizonte: 5
pasos: 500
corte: 0.8
```
:::

## Propiedades

- **Escalamiento.** Para $c > 0$, $\big(c^{-1/2} W_{ct}\big)_{t \ge 0}$ es otro movimiento browniano estándar.
- **Martingala.** $W_t$, $W_t^2 - t$ y $\exp(\theta W_t - \theta^2 t/2)$ son martingalas.
- **Propiedad de Markov fuerte.** Después de un tiempo de paro $\tau$, $W_{\tau + t} - W_\tau$ es un movimiento browniano independiente del pasado.
- **Recurrencia en una dimensión.** Visita cada nivel infinitas veces, pero el tiempo esperado para llegar a cualquier nivel distinto de 0 es infinito.

:::figura[Propiedad de escalamiento: en un horizonte de 4 en lugar de 1, el abanico de trayectorias es el doble de ancho, como predice el factor √4.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 0
  mu: 0
  sigma: 1
trayectorias: 60
horizonte: 4
pasos: 500
corte: 1
```
:::

## Errores comunes

- **Pensar que la dispersión crece linealmente.** La desviación estándar crece como $\sqrt{t}$; en 4 veces el tiempo la dispersión solo se duplica.
- **Suponer que los valores en tiempos distintos son independientes.** Lo independiente son los incrementos sobre intervalos ajenos; $W_s$ y $W_t$ tienen covarianza $\min(s, t)$.
- **Tratar las trayectorias como curvas suaves.** Son continuas pero no derivables; el cálculo ordinario no se aplica y se necesita el cálculo de Itô.

:::figura[Error común: los valores en tiempos distintos no son independientes. Con el corte a la mitad del horizonte, las trayectorias que van altas en el corte tienden a seguir altas al final.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 0
  mu: 0
  sigma: 1
trayectorias: 40
horizonte: 2
pasos: 400
corte: 0.5
```
:::

## Conexiones

Es el proceso con [[incrementos-independientes-y-estacionarios]] normales y uno de los [[procesos-gaussianos-como-procesos-estocasticos]], con marginales dadas por la [[distribucion-normal]]. Aparece como [[movimiento-browniano-como-limite-de-caminatas-aleatorias|límite de caminatas aleatorias]] y sus [[propiedades-de-las-trayectorias-brownianas]] lo hacen distinto de cualquier curva suave. Es una [[martingala]], su [[variacion-cuadratica]] es $t$ y es la base del [[movimiento-browniano-con-deriva]], el [[movimiento-browniano-geometrico]] y el [[puente-browniano]].

## Formulario

:::formula[Incrementos del movimiento browniano]
$$
W_t - W_s \sim \mathcal{N}(0, t - s), \qquad 0 \le s < t
$$

- $W_t$, $W_s$: posiciones en los tiempos $t$ y $s$.
- $t - s$: duración del intervalo, que es también la varianza del incremento.
:::

:::formula[Covarianza]
$$
\operatorname{Cov}(W_s, W_t) = \min(s, t)
$$

- $s$, $t$: dos tiempos cualesquiera.
- $\min(s, t)$: el menor de los dos.
:::

:::formula[Movimiento browniano con escala]
$$
\sigma W_t \sim \mathcal{N}(0, \sigma^2 t)
$$

- $\sigma$: volatilidad.
- $t$: tiempo transcurrido desde 0.
:::

:::formula[Escalamiento]
$$
\big(c^{-1/2} W_{ct}\big)_{t \ge 0} \overset{d}{=} (W_t)_{t \ge 0}
$$

- $c > 0$: factor de cambio de escala del tiempo.
- $\overset{d}{=}$: igualdad en distribución de los procesos completos.
:::
