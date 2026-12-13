---
id: cola-mg1-y-formula-de-pollaczek-khinchine
titulo: Cola M/G/1 y fórmula de Pollaczek-Khinchine
titulo_en: M/G/1 queue and the Pollaczek-Khinchine formula
alias:
  - fórmula de Pollaczek-Khinchine
  - cola M/G/1
  - fórmula P-K
modulo: 10
submodulo: '10.5'
orden: 5
nivel: avanzado
prerrequisitos:
  - cola-mm1
  - coeficiente-de-variacion
etiquetas:
  - teoría de colas
  - servicio general
  - variabilidad
  - tiempos de espera
resumen: >
  Cola con llegadas de Poisson, servicio de cualquier ley y un servidor. Su espera media depende de la
  media y de la variabilidad del servicio: Wq = λE[S²] / (2(1 - ρ)).
formula: 'W_q = \frac{\lambda\,\mathbb{E}[S^2]}{2(1 - \rho)} = \frac{1 + C_s^2}{2}\,\frac{\rho}{1 - \rho}\,\mathbb{E}[S]'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: mg1
    servicio: M
    lambda: 0.8
    mu: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En una caseta de verificación vehicular, la revisión de cada auto tarda casi siempre lo mismo: un minuto. En la ventanilla de trámites de una oficina, en cambio, la mayoría de los trámites son rápidos, pero algunos tardan muchísimo. Si en ambos casos llegan 0.8 clientes por minuto y el servicio dura un minuto en promedio, ¿esperan lo mismo los clientes?

La respuesta es no, y la diferencia es grande. La cola M/G/1 permite cualquier ley para el servicio, no solo la exponencial, y la fórmula de Pollaczek-Khinchine dice exactamente cuánto se espera: la espera media es proporcional al segundo momento del servicio, no solo a su media. Un servicio variable produce clientes "atorados" detrás de un trámite largo, y esos episodios dominan el promedio.

Escrita con el coeficiente de variación del servicio, la fórmula separa dos efectos: un factor $\rho/(1 - \rho)$ que depende de qué tan cargado está el sistema y un factor $(1 + C_s^2)/2$ que mide la variabilidad. Servicios constantes ($C_s = 0$) dan la mitad de espera que los exponenciales ($C_s = 1$); servicios muy variables multiplican la espera.

## Definición

:::definicion[Cola M/G/1]
Llegadas de Poisson de tasa $\lambda$, un servidor y tiempos de servicio $S_1, S_2, \dots$ independientes con una ley cualquiera de media $\mathbb{E}[S]$ y segundo momento $\mathbb{E}[S^2]$ finitos. La intensidad de tráfico es $\rho = \lambda\,\mathbb{E}[S]$.
:::

:::teorema[Fórmula de Pollaczek-Khinchine]
Si $\rho < 1$, la espera media en la fila en régimen estacionario es
$$
W_q = \frac{\lambda\,\mathbb{E}[S^2]}{2(1 - \rho)} = \frac{1 + C_s^2}{2}\,\frac{\rho}{1 - \rho}\,\mathbb{E}[S], \qquad C_s^2 = \frac{\operatorname{Var}(S)}{\mathbb{E}[S]^2},
$$
y además $W = W_q + \mathbb{E}[S]$, $L_q = \lambda W_q$ y $L = \lambda W$.
:::

:::nota[Qué significa cada símbolo]
- $\lambda$: tasa de llegadas.
- $S$, $S_i$: duración de un servicio.
- $\mathbb{E}[S]$: duración media del servicio; $\mathbb{E}[S^2]$: su segundo momento.
- $\operatorname{Var}(S)$: varianza del servicio.
- $C_s^2$: cuadrado del coeficiente de variación del servicio.
- $\rho = \lambda\,\mathbb{E}[S]$: intensidad de tráfico.
- $W_q$, $W$: tiempo medio en la fila y en el sistema.
- $L_q$, $L$: número medio en la fila y en el sistema.
:::

## Cómo usar la visualización

La escena muestra la fila y al servidor con la barra de avance del servicio en curso. La gráfica de la izquierda dibuja la espera media teórica, en unidades de $\mathbb{E}[S]$, en función de $\rho$ para las cuatro leyes de servicio, con la elegida resaltada y el punto simulado encima. La de la derecha sigue el promedio acumulado de las esperas simuladas, que se acerca a la fórmula. El encabezado evalúa Pollaczek-Khinchine con los números actuales.

Los controles eligen la ley del servicio (exponencial, determinista, Erlang o hiperexponencial), su variabilidad, $\lambda$ y $\mu$.

Experimentos sugeridos:

- Con servicio exponencial, verifica que la espera media se acerca a 4, como en M/M/1.
- Cambia a determinista y observa que baja a 2.
- Cambia a hiperexponencial y observa que el promedio acumulado sube a saltos, por los servicios muy largos.

## Ejemplo

En la caseta de verificación llegan $\lambda = 0.8$ autos por minuto y cada revisión dura exactamente $\mathbb{E}[S] = 1$ minuto, así que $\operatorname{Var}(S) = 0$.

1. Intensidad de tráfico: $\rho = 0.8 \times 1 = 0.8$.
2. Segundo momento: $\mathbb{E}[S^2] = \operatorname{Var}(S) + \mathbb{E}[S]^2 = 1$.
3. Espera media: $W_q = \frac{0.8 \times 1}{2 \times 0.2} = 2$ minutos.
4. Con la forma del coeficiente: $C_s^2 = 0$, factor $\frac{1}{2}$, y $\frac{1}{2} \times 4 \times 1 = 2$.
5. En la ventanilla de trámites con servicio hiperexponencial de $C_s^2 = 4$, la espera sería $\frac{5}{2} \times 4 = 10$ minutos, cinco veces más con la misma media.

:::figura[El ejemplo de la caseta M/D/1: con servicios constantes la espera media simulada se acerca a 2 minutos, la mitad que en M/M/1.]{componente="QueueSimulator"}
```yaml
modo: mg1
servicio: D
lambda: 0.8
mu: 1
clientes: 6000
```
:::

## Propiedades

- **Dependencia del segundo momento.** Con media fija, la espera crece linealmente con $C_s^2$.
- **Casos particulares.** M/M/1 ($C_s^2 = 1$): $W_q = \rho\,\mathbb{E}[S]/(1 - \rho)$. M/D/1 ($C_s^2 = 0$): la mitad. M/E$_k$/1: factor $(1 + 1/k)/2$.
- **Saturación.** Para cualquier ley, $W_q \to \infty$ cuando $\rho \to 1$.
- **Aproximación de Kingman.** Para llegadas no Poisson, $W_q \approx \frac{C_a^2 + C_s^2}{2}\frac{\rho}{1 - \rho}\mathbb{E}[S]$, que extiende el mismo razonamiento.

:::figura[Propiedad de dependencia del segundo momento: una ventanilla de trámites con servicio hiperexponencial de C² = 4 (λ = 0.8, media 1) tiene espera media teórica de 10 minutos; con 8000 clientes la simulación queda cerca de 11, porque unos pocos servicios larguísimos pesan mucho.]{componente="QueueSimulator"}
```yaml
modo: mg1
servicio: H
cv2: 4
lambda: 0.8
mu: 1
clientes: 8000
```
:::

## Errores comunes

- **Creer que solo importa la media del servicio.** Dos servicios con la misma media pueden producir esperas muy distintas.
- **Usar M/M/1 para servicios casi constantes.** Duplica la espera estimada.
- **Esperar convergencia rápida con servicios muy variables.** El promedio de las esperas tarda mucho en estabilizarse, porque está dominado por pocos servicios larguísimos.

:::figura[Error común: convergencia lenta. Con servicio hiperexponencial de C² = 8 (λ = 0.8, media 1), la espera teórica es 18 minutos y el promedio acumulado de las esperas simuladas sube a saltos.]{componente="QueueSimulator"}
```yaml
modo: mg1
servicio: H
cv2: 8
lambda: 0.8
mu: 1
clientes: 8000
```
:::

## Conexiones

Generaliza la [[cola-mm1]] a servicios de cualquier ley y usa el [[coeficiente-de-variacion]] para medir su variabilidad; la [[notacion-de-kendall]] la escribe M/G/1. El servicio $E_k$ sigue la [[distribucion-de-erlang]] y el segundo momento se obtiene de la [[varianza]]. La [[ley-de-little]] convierte $W_q$ en $L_q$, y la [[paradoja-de-la-inspeccion]] explica por qué un cliente que llega encuentra en promedio un servicio residual de $\mathbb{E}[S^2]/(2\mathbb{E}[S])$.

## Formulario

:::formula[Pollaczek-Khinchine]
$$
W_q = \frac{\lambda\,\mathbb{E}[S^2]}{2(1 - \rho)}
$$

- $W_q$: espera media en la fila.
- $\lambda$: tasa de llegadas.
- $\mathbb{E}[S^2]$: segundo momento del servicio.
- $\rho = \lambda\,\mathbb{E}[S]$: intensidad de tráfico.
:::

:::formula[Forma con el coeficiente de variación]
$$
W_q = \frac{1 + C_s^2}{2}\,\frac{\rho}{1 - \rho}\,\mathbb{E}[S], \qquad C_s^2 = \frac{\operatorname{Var}(S)}{\mathbb{E}[S]^2}
$$

- $C_s^2$: cuadrado del coeficiente de variación del servicio.
- $\operatorname{Var}(S)$: varianza del servicio; $\mathbb{E}[S]$: su media.
- $\rho$: intensidad de tráfico.
:::

:::formula[Otras medidas]
$$
W = W_q + \mathbb{E}[S], \qquad L_q = \lambda W_q, \qquad L = \lambda W
$$

- $W$: tiempo medio en el sistema.
- $L_q$, $L$: número medio en la fila y en el sistema.
- $\lambda$: tasa de llegadas.
:::

:::formula[Aproximación de Kingman]
$$
W_q \approx \frac{C_a^2 + C_s^2}{2}\,\frac{\rho}{1 - \rho}\,\mathbb{E}[S]
$$

- $C_a^2$: cuadrado del coeficiente de variación de los tiempos entre llegadas.
- $C_s^2$: el del servicio.
- $\rho$, $\mathbb{E}[S]$: intensidad de tráfico y servicio medio.
:::
